from django.shortcuts import render, get_object_or_404
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.core.paginator import Paginator
from django.db.models import Q, Avg, Count, Min, Max
from django.utils import timezone
from datetime import timedelta
import json
import logging

from .utils import check_rank, TRACKED_PAGES, get_rank_history
from .models import KeywordRanking, ScheduledCheck

logger = logging.getLogger(__name__)


def index(request):
    """Home page"""
    # Get recent checks for dashboard
    recent_checks = KeywordRanking.objects.all()[:10]
    
    # Calculate statistics
    stats = {
        'total_checks': KeywordRanking.objects.count(),
        'avg_position': KeywordRanking.objects.filter(position__isnull=False).aggregate(Avg('position'))['position__avg'],
        'top_3_count': KeywordRanking.objects.filter(position__lte=3).count(),
        'page_1_count': KeywordRanking.objects.filter(position__lte=10).count(),
    }
    
    return render(request, "rankchecker/index.html", {
        'recent_checks': recent_checks,
        'stats': stats,
    })


@require_http_methods(["POST"])
def check(request):
    """Single keyword/URL check"""
    keyword = request.POST.get("keyword", "").strip()
    url = request.POST.get("url", "").strip()
    
    if not keyword or not url:
        return render(request, "rankchecker/index.html", {
            "error": "Please fill in both fields.",
            'recent_checks': KeywordRanking.objects.all()[:10]
        })
    
    # Validate URL format
    if not url.startswith(('http://', 'https://')):
        url = 'https://' + url
    
    try:
        position, all_results = check_rank(keyword, url)
        
        # Save to database
        ranking = KeywordRanking.objects.create(
            keyword=keyword,
            url=url,
            position=position if isinstance(position, int) else None
        )
        
        # Add title and snippet if found
        if all_results and isinstance(position, int):
            for result in all_results:
                if result.get('is_target'):
                    ranking.title = result.get('title', '')[:500]
                    ranking.snippet = result.get('snippet', '')
                    ranking.save()
                    break
                    
    except Exception as e:
        logger.error(f"Error checking rank for {keyword}: {str(e)}")
        position = "Error"
        all_results = []
    
    return render(request, "rankchecker/result.html", {
        "keyword": keyword,
        "url": url,
        "position": position,
        "all_results": all_results,
    })


def bulk_check(request):
    """Automatically checks all predefined URLs"""
    results = []
    
    for page in TRACKED_PAGES:
        try:
            position, _ = check_rank(page["keyword"], page["url"])
            
            # Save to database
            KeywordRanking.objects.create(
                keyword=page["keyword"],
                url=page["url"],
                position=position if isinstance(position, int) else None
            )
        except Exception as e:
            logger.error(f"Bulk check error for {page['keyword']}: {str(e)}")
            position = "Error"
        
        results.append({
            "keyword": page["keyword"],
            "url": page["url"],
            "position": position,
        })
    
    # Calculate summary statistics
    found_count = sum(1 for r in results if isinstance(r['position'], int))
    top_3_count = sum(1 for r in results if isinstance(r['position'], int) and r['position'] <= 3)
    page_1_count = sum(1 for r in results if isinstance(r['position'], int) and r['position'] <= 10)
    
    return render(request, "rankchecker/bulk_result.html", {
        "results": results,
        "summary": {
            "total": len(results),
            "found": found_count,
            "top_3": top_3_count,
            "page_1": page_1_count,
        }
    })


def history(request):
    """Show historical ranking data"""
    # Get filter parameters
    keyword_filter = request.GET.get('keyword', '')
    url_filter = request.GET.get('url', '')
    days = int(request.GET.get('days', 30))
    
    # Base queryset
    rankings = KeywordRanking.objects.all()
    
    if keyword_filter:
        rankings = rankings.filter(keyword__icontains=keyword_filter)
    if url_filter:
        rankings = rankings.filter(url__icontains=url_filter)
    
    # Filter by days
    cutoff_date = timezone.now() - timedelta(days=days)
    rankings = rankings.filter(checked_at__gte=cutoff_date)
    
    # Group by keyword/URL pair
    history_data = {}
    for r in rankings:
        key = f"{r.keyword}||{r.url}"
        if key not in history_data:
            history_data[key] = {
                'keyword': r.keyword,
                'url': r.url,
                'entries': [],
                'best_position': None,
                'worst_position': None,
                'avg_position': None,
                'last_check': r.checked_at
            }
        
        history_data[key]['entries'].append({
            'position': r.position,
            'checked_at': r.checked_at,
            'category': r.rank_category
        })
        
        # Update stats
        if r.position:
            if history_data[key]['best_position'] is None or r.position < history_data[key]['best_position']:
                history_data[key]['best_position'] = r.position
            if history_data[key]['worst_position'] is None or r.position > history_data[key]['worst_position']:
                history_data[key]['worst_position'] = r.position
        
        if r.checked_at > history_data[key]['last_check']:
            history_data[key]['last_check'] = r.checked_at
    
    # Calculate averages and sort entries
    for key, data in history_data.items():
        positions = [e['position'] for e in data['entries'] if e['position']]
        if positions:
            data['avg_position'] = round(sum(positions) / len(positions), 1)
        data['entries'].sort(key=lambda x: x['checked_at'], reverse=True)
    
    # Paginate results
    paginator = Paginator(list(history_data.values()), 20)
    page_number = request.GET.get('page')
    page_obj = paginator.get_page(page_number)
    
    return render(request, "rankchecker/history.html", {
        'page_obj': page_obj,
        'keyword_filter': keyword_filter,
        'url_filter': url_filter,
        'days': days,
    })


def ranking_details(request, pk):
    """View details of a specific ranking check"""
    ranking = get_object_or_404(KeywordRanking, pk=pk)
    
    # Get previous and next rankings for same keyword/url
    previous = KeywordRanking.objects.filter(
        keyword=ranking.keyword,
        url=ranking.url,
        checked_at__lt=ranking.checked_at
    ).order_by('-checked_at').first()
    
    next_check = KeywordRanking.objects.filter(
        keyword=ranking.keyword,
        url=ranking.url,
        checked_at__gt=ranking.checked_at
    ).order_by('checked_at').first()
    
    # Calculate position change
    position_change = None
    if previous and previous.position and ranking.position:
        position_change = previous.position - ranking.position  # Positive = improvement
    
    return render(request, "rankchecker/ranking_details.html", {
        'ranking': ranking,
        'previous': previous,
        'next_check': next_check,
        'position_change': position_change,
    })


def dashboard(request):
    """Dashboard with charts and analytics"""
    # Last 30 days data
    last_30_days = timezone.now() - timedelta(days=30)
    
    # Get all checks in last 30 days
    recent_rankings = KeywordRanking.objects.filter(checked_at__gte=last_30_days)
    
    # Prepare chart data
    chart_data = {
        'dates': [],
        'positions': {},
    }
    
    # Group by date
    date_groups = {}
    for r in recent_rankings:
        date_key = r.checked_at.strftime('%Y-%m-%d')
        if date_key not in date_groups:
            date_groups[date_key] = []
        if r.position:
            date_groups[date_key].append(r.position)
    
    # Calculate average position per day
    for date in sorted(date_groups.keys()):
        chart_data['dates'].append(date)
        avg_pos = sum(date_groups[date]) / len(date_groups[date])
        chart_data['positions'][date] = round(avg_pos, 1)
    
    # Top performing keywords
    top_keywords = KeywordRanking.objects.filter(
        position__isnull=False
    ).values('keyword').annotate(
        avg_position=Avg('position'),
        check_count=Count('id')
    ).filter(check_count__gte=2).order_by('avg_position')[:10]
    
    # Keywords needing improvement (worst positions)
    worst_keywords = KeywordRanking.objects.filter(
        position__isnull=False
    ).values('keyword').annotate(
        avg_position=Avg('position'),
        check_count=Count('id')
    ).filter(check_count__gte=2).order_by('-avg_position')[:10]
    
    context = {
        'total_checks': KeywordRanking.objects.count(),
        'unique_keywords': KeywordRanking.objects.values('keyword').distinct().count(),
        'unique_urls': KeywordRanking.objects.values('url').distinct().count(),
        'avg_position_overall': KeywordRanking.objects.filter(position__isnull=False).aggregate(Avg('position'))['position__avg'],
        'chart_data': json.dumps(chart_data),
        'top_keywords': top_keywords,
        'worst_keywords': worst_keywords,
        'recent_checks': KeywordRanking.objects.all()[:20],
    }
    
    return render(request, "rankchecker/dashboard.html", context)


@require_http_methods(["GET"])
def api_check_rank(request):
    """API endpoint for checking ranks (returns JSON)"""
    keyword = request.GET.get('keyword', '').strip()
    url = request.GET.get('url', '').strip()
    
    if not keyword or not url:
        return JsonResponse({'error': 'Missing keyword or url'}, status=400)
    
    try:
        position, all_results = check_rank(keyword, url)
        
        # Save to database
        KeywordRanking.objects.create(
            keyword=keyword,
            url=url,
            position=position if isinstance(position, int) else None
        )
        
        return JsonResponse({
            'success': True,
            'keyword': keyword,
            'url': url,
            'position': position,
            'results': all_results[:10]  # Return only top 10 for API
        })
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


def export_data(request):
    """Export ranking data as CSV"""
    import csv
    from django.http import HttpResponse
    
    response = HttpResponse(content_type='text/csv')
    response['Content-Disposition'] = 'attachment; filename="rankings_export.csv"'
    
    writer = csv.writer(response)
    writer.writerow(['Keyword', 'URL', 'Position', 'Checked At', 'Title', 'Snippet'])
    
    rankings = KeywordRanking.objects.all().order_by('-checked_at')
    for r in rankings:
        writer.writerow([
            r.keyword,
            r.url,
            r.position if r.position else 'Not Found',
            r.checked_at.strftime('%Y-%m-%d %H:%M:%S'),
            r.title or '',
            r.snippet or '',
        ])
    
    return response