from django.db.models import Count, Q, Min
from django.utils import timezone
from rest_framework import viewsets, filters, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend

from .models import Ticket
from .serializers import TicketSerializer
from .services import classify_ticket


class TicketViewSet(viewsets.ModelViewSet):
    queryset = Ticket.objects.all()
    serializer_class = TicketSerializer
    http_method_names = ['get', 'post', 'patch', 'head', 'options']

    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['category', 'priority', 'status']
    search_fields = ['title', 'description']

    @action(detail=False, methods=['get'], url_path='stats')
    def stats(self, request):
        agg = Ticket.objects.aggregate(
            total=Count('id'),
            open_count=Count('id', filter=Q(status='open')),
            first_created=Min('created_at'),
            # Priority breakdown — all in one query
            priority_low=Count('id', filter=Q(priority='low')),
            priority_medium=Count('id', filter=Q(priority='medium')),
            priority_high=Count('id', filter=Q(priority='high')),
            priority_critical=Count('id', filter=Q(priority='critical')),
            # Category breakdown — all in one query
            category_billing=Count('id', filter=Q(category='billing')),
            category_technical=Count('id', filter=Q(category='technical')),
            category_account=Count('id', filter=Q(category='account')),
            category_general=Count('id', filter=Q(category='general')),
        )

        total = agg['total']
        first_created = agg['first_created']

        if total == 0 or first_created is None:
            avg_per_day = 0.0
        else:
            days = (timezone.now() - first_created).days + 1
            avg_per_day = round(total / days, 2)

        return Response({
            'total_tickets': total,
            'open_tickets': agg['open_count'],
            'avg_tickets_per_day': avg_per_day,
            'priority_breakdown': {
                'low': agg['priority_low'],
                'medium': agg['priority_medium'],
                'high': agg['priority_high'],
                'critical': agg['priority_critical'],
            },
            'category_breakdown': {
                'billing': agg['category_billing'],
                'technical': agg['category_technical'],
                'account': agg['category_account'],
                'general': agg['category_general'],
            },
        })

    @action(detail=False, methods=['post'], url_path='classify')
    def classify(self, request):
        description = request.data.get('description', '').strip()

        if not description:
            return Response(
                {'error': 'description is required'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        result = classify_ticket(description)
        return Response(result)
