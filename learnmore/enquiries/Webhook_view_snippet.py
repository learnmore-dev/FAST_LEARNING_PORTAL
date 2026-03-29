# ============================================================
# views.py mein yeh 2 classes add karo (existing ke saath)
# ============================================================

# ✅ 1. CALL LOG LIST/CREATE — existing view update (serializer fields add)
class CallLogListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        calls = CallLog.objects.all().order_by("-call_date", "-call_time")
        return Response(CallLogSerializer(calls, many=True).data)

    def post(self, request):
        serializer = CallLogSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ✅ 2. MYOPERATOR WEBHOOK — yeh URL MyOperator dashboard mein set karein
class MyOperatorWebhookView(APIView):
    permission_classes = [AllowAny]  # MyOperator ko auth nahi chahiye

    def post(self, request):
        data = request.data

        # MyOperator ke fields parse karo
        caller_number   = data.get("caller_number", "")
        receiver_number = data.get("receiver_number", "")
        call_type       = data.get("call_type", "unknown").lower()
        start_time_str  = data.get("start_time", "")
        end_time_str    = data.get("end_time", "")
        duration        = int(data.get("duration", 0) or 0)
        recording_url   = data.get("recording_url", "")

        if not caller_number:
            return Response({"error": "caller_number required"}, status=status.HTTP_400_BAD_REQUEST)

        # start_time se call_date aur call_time nikalo
        call_date = localdate()
        call_time = localtime().time()

        if start_time_str:
            try:
                from django.utils.dateparse import parse_datetime
                from django.utils.timezone import make_aware
                import datetime

                # "2026-03-28 10:30:00" format parse karo
                dt = parse_datetime(start_time_str)
                if dt is None:
                    # Try manual parse
                    dt = datetime.datetime.strptime(start_time_str, "%Y-%m-%d %H:%M:%S")
                    dt = make_aware(dt)
                call_date = dt.date()
                call_time = dt.time()
            except Exception:
                pass  # Default to today if parsing fails

        # End time parse
        end_time_obj = None
        if end_time_str:
            try:
                from django.utils.dateparse import parse_datetime
                from django.utils.timezone import make_aware
                import datetime
                et = parse_datetime(end_time_str)
                if et is None:
                    et = datetime.datetime.strptime(end_time_str, "%Y-%m-%d %H:%M:%S")
                    et = make_aware(et)
                end_time_obj = et
            except Exception:
                pass

        # CallLog save karo
        call_log = CallLog.objects.create(
            phone_id        = data.get("phone_id", receiver_number or ""),
            caller_number   = caller_number,
            call_date       = call_date,
            call_time       = call_time,
            receiver_number = receiver_number,
            call_type       = call_type if call_type in ["incoming", "outgoing", "missed"] else "unknown",
            duration        = duration,
            recording_url   = recording_url or None,
            end_time        = end_time_obj,
        )

        return Response({"message": "Call log saved", "id": call_log.id}, status=status.HTTP_201_CREATED)