from django.conf import settings
from urllib.parse import urlparse
import requests
import time
from django.core.cache import cache
import logging

logger = logging.getLogger(__name__)

def clean_domain(url):
    """Extract and clean domain from URL"""
    try:
        parsed = urlparse(url)
        domain = parsed.netloc.replace("www.", "")
        # Remove port if present
        domain = domain.split(':')[0]
        return domain.lower()
    except:
        return ""

def clean_url_for_match(url):
    """Clean URL for matching (remove trailing slashes, www, etc.)"""
    parsed = urlparse(url)
    path = parsed.path.rstrip('/')
    domain = parsed.netloc.replace("www.", "")
    return f"{domain}{path}".lower()

# Tracked pages for bulk checking
TRACKED_PAGES = [
    # ---------- BTM ----------
    {"url": "https://learnmoretechnologies.in/aws-training-in-btm/", "keyword": "AWS Training in BTM"},
    {"url": "https://learnmoretechnologies.in/python-training-in-btm/", "keyword": "Python Training in BTM"},
    {"url": "https://learnmoretechnologies.in/devops-training-in-btm/", "keyword": "DevOps Training in BTM"},
    {"url": "https://learnmoretechnologies.in/software-testing-training-in-btm/", "keyword": "Software Testing Training in BTM"},
    {"url": "https://learnmoretechnologies.in/the-best-java-full-stack-training-in-btm/", "keyword": "Java full stack training in BTM"},
    {"url": "https://learnmoretechnologies.in/python-full-stack-training-in-btm/", "keyword": "Python Full Stack training in BTM"},
    {"url": "https://learnmoretechnologies.in/data-analytics-training-in-btm/", "keyword": "Data Analytics training in BTM"},
    {"url": "https://learnmoretechnologies.in/microsoft-azure-training-in-btm/", "keyword": "Microsoft Azure training in BTM"},

    # ---------- Marathahalli ----------
    {"url": "https://learnmoretechnologies.in/aws-training-in-marathahalli/", "keyword": "AWS Training in Marathahalli"},
    {"url": "https://learnmoretechnologies.in/python-training-in-marathahalli/", "keyword": "Python training in Marathahalli"},
    {"url": "https://learnmoretechnologies.in/devops-training-in-marathahalli/", "keyword": "DevOps Training in Marathahalli"},
    {"url": "https://learnmoretechnologies.in/software-testing-training-in-marathahalli/", "keyword": "Software Testing Training in Marathahalli"},
    {"url": "https://learnmoretechnologies.in/data-science-python-training-in-marathahalli/", "keyword": "Data Science Training in Marathahalli"},
    {"url": "https://learnmoretechnologies.in/power-bi-training-in-marathahalli/", "keyword": "Power BI Training in Marathahalli"},
    {"url": "https://learnmoretechnologies.in/java-training-in-marathahalli/", "keyword": "Java Training in Marathahalli"},
    {"url": "https://learnmoretechnologies.in/java-full-stack-training-in-marathahalli/", "keyword": "Java Full Stack Training in Marathahalli"},
    {"url": "https://learnmoretechnologies.in/best-data-analytics-training-in-marathahalli/", "keyword": "Data Analytics training in Marathahalli"},
    {"url": "https://learnmoretechnologies.in/microsoft-azure-training-in-marathahalli/", "keyword": "Microsoft Azure training in Marathahalli"},
    {"url": "https://learnmoretechnologies.in/python-full-stack-training-in-marathahalli/", "keyword": "Python Full Stack Training in Marathahalli"},

    # ---------- Kalyan Nagar ----------
    {"url": "https://learnmoretechnologies.in/aws-training-in-kalyan-nagar/", "keyword": "AWS Training in Kalyan Nagar"},
    {"url": "https://learnmoretechnologies.in/python-training-in-kalyan-nagar/", "keyword": "Python Training in Kalyan Nagar"},
    {"url": "https://learnmoretechnologies.in/devops-training-in-kalyan-nagar/", "keyword": "DevOps Training in Kalyan Nagar"},
    {"url": "https://learnmoretechnologies.in/software-testing-training-in-kalyan-nagar/", "keyword": "Software Testing Training in Kalyan Nagar"},
    {"url": "https://learnmoretechnologies.in/data-science-training-in-kalyan-nagar/", "keyword": "Data Science Training In Kalyan Nagar"},
    {"url": "https://learnmoretechnologies.in/data-analytics-training-in-kalyan-nagar/", "keyword": "Data Analytics Training in Kalyan Nagar"},
    {"url": "https://learnmoretechnologies.in/power-bi-training-in-kalyan-nagar/", "keyword": "Power BI Training in Kalyan Nagar"},
    {"url": "https://learnmoretechnologies.in/java-training-in-kalyan-nagar/", "keyword": "Java Training in Kalyan Nagar"},
    {"url": "https://learnmoretechnologies.in/java-full-stack-training-in-kalyan-nagar/", "keyword": "Java Full Stack Training in Kalyan Nagar"},
    {"url": "https://learnmoretechnologies.in/microsoft-azure-training-in-kalyan-nagar/", "keyword": "Microsoft Azure Training In Kalyan Nagar"},
    {"url": "https://learnmoretechnologies.in/python-full-stack-training-in-kalyan-nagar/", "keyword": "Python Full Stack Training in Kalyan Nagar"},

    # ---------- Bangalore ----------
    {"url": "https://learnmoretechnologies.in/aws-training-in-bangalore/", "keyword": "AWS Training in Bangalore"},
    {"url": "https://learnmoretechnologies.in/python-training-in-bangalore/", "keyword": "Python training in Bangalore"},
    {"url": "https://learnmoretechnologies.in/devops-training-in-bangalore/", "keyword": "DevOps Training in Bangalore"},
    {"url": "https://learnmoretechnologies.in/software-testing-training-in-bangalore/", "keyword": "Software Testing Training in Bangalore"},
    {"url": "https://learnmoretechnologies.in/data-science-training-in-bangalore/", "keyword": "Data Science Training in Bangalore"},
    {"url": "https://learnmoretechnologies.in/best-data-analytics-training-in-bangalore/", "keyword": "Data Analytics training in Bangalore"},
    {"url": "https://learnmoretechnologies.in/power-bi-training-in-bangalore/", "keyword": "Power BI Training in Bangalore"},
    {"url": "https://learnmoretechnologies.in/java-training-in-bangalore/", "keyword": "Java Training in Bangalore"},
    {"url": "https://learnmoretechnologies.in/best-java-full-stack-training-in-bangalore/", "keyword": "Java Full Stack Training in Bangalore"},
    {"url": "https://learnmoretechnologies.in/python-full-stack-training-in-bangalore/", "keyword": "Python Full Stack Training in Bangalore"},
    {"url": "https://learnmoretechnologies.in/microsoft-azure-training-in-bangalore/", "keyword": "Microsoft Azure training in Bangalore"},

    # ---------- Whitefield ----------
    {"url": "https://learnmoretechnologies.in/aws-training-in-whitefield/", "keyword": "Aws Training in Whitefield"},
    {"url": "https://learnmoretechnologies.in/python-training-in-whitefield/", "keyword": "Python Training in Whitefield"},
    {"url": "https://learnmoretechnologies.in/devops-training-in-whitefield/", "keyword": "DevOps Training in Whitefield"},
    {"url": "https://learnmoretechnologies.in/software-testing-training-in-whitefield/", "keyword": "Software Testing Training In Whitefield"},
    {"url": "https://learnmoretechnologies.in/best-java-full-stack-training-in-whitefield/", "keyword": "Java Full Stack Training in Whitefield"},
    {"url": "https://learnmoretechnologies.in/best-python-full-stack-training-in-whitefield/", "keyword": "Python Full Stack Training in Whitefield"},
    {"url": "https://learnmoretechnologies.in/data-analytics-training-in-whitefield/", "keyword": "Data Analytics training in Whitefield"},
    {"url": "https://learnmoretechnologies.in/microsoft-azure-training-in-whitefield/", "keyword": "Microsoft Azure training in Whitefield"},
]

def check_rank(keyword, target_url, num_results=100):
    """
    Check Google ranking for a keyword and URL using Serper.dev API
    
    Returns:
        tuple: (position, all_results_list)
        position can be int, "Not Found", or "Error"
    """
    # Check cache first
    cache_key = f"rank_{keyword}_{target_url}_{num_results}"
    cached_result = cache.get(cache_key)
    if cached_result:
        logger.info(f"Cache hit for {keyword} - {target_url}")
        return cached_result
    
    api_url = "https://google.serper.dev/search"
    payload = {
        "q": keyword,
        "num": num_results,
        "gl": "in",  # Country: India
        "hl": "en"   # Language: English
    }
    headers = {
        "X-API-KEY": settings.SERPER_API_KEY,
        "Content-Type": "application/json"
    }
    
    try:
        response = requests.post(api_url, json=payload, headers=headers, timeout=15)
        response.raise_for_status()
        data = response.json()
    except requests.exceptions.Timeout:
        logger.error(f"Timeout error for keyword: {keyword}")
        return "Error", []
    except requests.exceptions.RequestException as e:
        logger.error(f"API request error for {keyword}: {str(e)}")
        return "Error", []
    except Exception as e:
        logger.error(f"Unexpected error for {keyword}: {str(e)}")
        return "Error", []
    
    target_domain = clean_domain(target_url)
    target_clean = clean_url_for_match(target_url)
    target_position = "Not Found"
    all_results = []
    
    # Process organic results
    organic_results = data.get("organic", [])
    
    for i, result in enumerate(organic_results, start=1):
        link = result.get("link", "")
        title = result.get("title", "")
        snippet = result.get("snippet", "")
        
        if not link:
            continue
            
        result_domain = clean_domain(link)
        result_clean = clean_url_for_match(link)
        
        # Check if this result matches our target URL
        is_target = (target_domain == result_domain and 
                    (target_url in link or target_clean in result_clean))
        
        if is_target and target_position == "Not Found":
            target_position = i
            
        all_results.append({
            "position": i,
            "title": title,
            "link": link,
            "domain": result_domain,
            "snippet": snippet,
            "is_target": is_target,
        })
        
        # Stop if we've gone beyond position 100 and found the target
        if i >= num_results and target_position != "Not Found":
            break
    
    # Also check knowledge graph and other sections if needed
    if target_position == "Not Found":
        # Check in knowledge graph
        knowledge_graph = data.get("knowledgeGraph", {})
        kg_link = knowledge_graph.get("link", "")
        if kg_link and clean_domain(kg_link) == target_domain:
            target_position = "Knowledge Graph"
    
    result = (target_position, all_results)
    
    # Cache for 2 hours (Serper has limits)
    cache.set(cache_key, result, 7200)
    
    return result


def get_rank_history(keyword, url, days=30):
    """Get historical ranking data from database"""
    from .models import KeywordRanking
    from django.utils import timezone
    from datetime import timedelta
    
    cutoff_date = timezone.now() - timedelta(days=days)
    
    history = KeywordRanking.objects.filter(
        keyword=keyword,
        url=url,
        checked_at__gte=cutoff_date
    ).order_by('checked_at')
    
    return [
        {
            'position': h.position,
            'date': h.checked_at,
            'category': h.rank_category
        }
        for h in history
    ]


def get_position_color(position):
    """Return color class based on position"""
    if position == "Not Found" or position == "Error":
        return "danger"
    elif isinstance(position, int):
        if position <= 3:
            return "success"
        elif position <= 10:
            return "info"
        elif position <= 30:
            return "warning"
        else:
            return "secondary"
    return "secondary"