import json
import logging
from django.utils import timezone
from django.db.models import Count, Q, F
from django.db.models.functions import TruncMonth


from django.db.models.functions import TruncMonth, Coalesce 
from .models import MemberRecord, MethodOfEntry

from django.db import transaction

from rest_framework import viewsets, status, permissions, filters, generics
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.pagination import PageNumberPagination
from django_filters.rest_framework import DjangoFilterBackend

logger = logging.getLogger(__name__)

MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

# --- MODELS ---
from .models import (
    MemberRecord, BaptismRecord, ChildDedication,
    WeddingNotification, Department, DepartmentRole, ChurchWorker, DepartmentalReport,
    Bulletin, Meeting, MeetingAttendance, AttendanceSheetUpload,
    AbsenceApology, HolyCommunion, Event, DepartmentalEvent, 
    DepartmentalMeetingAttendance, DepartmentalMeeting, TransferRequest,PrayerCell
)

# --- SERIALIZERS ---
from .serializers import (
    MemberRecordSerializer, BaptismSerializer, ChildDedicationSerializer,
    WeddingNotificationSerializer, DepartmentSerializer, DepartmentRoleSerializer,
    ChurchWorkerSerializer, DepartmentalReportSerializer, BulletinSerializer, 
    MeetingSerializer, MeetingAttendanceSerializer, AttendanceSheetUploadSerializer, 
    AbsenceApologySerializer, DashboardAnalyticsSerializer, HolyCommunionSerializer, 
    EventSerializer, DepartmentalEventSerializer, DepartmentalMeetingAttendanceSerializer, 
    DepartmentalMeetingSerializer, TransferRequestSerializer, PrayerCellSerializer
)

# --- CENTRALIZED PERMISSIONS ---
from authentication.permissions import (
    get_user_role,
    IsChurchClerk,
    IsLeadershipReadOnlyOrClerkWrite,
    IsCommunicationOrClerk,
    IsClerkOrPastorOrElder,
    DepartmentalReportPermission,
    CanManageDepartmentEvents,
    IsDepartmentLeaderOrLeadershipForMeeting,
    RoleBasedEventAccessPermission
)

# --- SERVICES ---
from .services import (
    send_welcome_baptism_notifications, 
    send_certificate_reminder_notifications,
    send_welcome_dedication_notifications,
    send_dedication_certificate_reminder_notifications,
    # --- GOOGLE INTEGRATION SERVICES ---
    # GoogleDriveSyncService,
    # GoogleSheetsSyncService
)


# --- PAGINATION ---

class StandardResultsSetPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 100


# --- VIEWSETS ---

import re

from django.db.models import Case, When, Value, IntegerField

PASTOR_ALIASES = {
    "jacob akali": "Pr. Jacob Akali",
    "jacob akal": "Pr. Jacob Akali",
    "pr jacob akali": "Pr. Jacob Akali",
    "pr. jacob akali": "Pr. Jacob Akali",
    "pr. jacob akal": "Pr. Jacob Akali",
    "pr. jacob achewa akali": "Pr. Jacob Akali",
    "pr. jacob akiali": "Pr. Jacob Akali",
    "prt. jacob akali": "Pr. Jacob Akali",
    "pr. jacob nyanoti": "Pr. Jacob Akali",
    "kennedy nyakawa ombati": "Pr. Kennedy Ombati",
    "pr. kennedy ombati": "Pr. Kennedy Ombati",
    "polycarp nyang'au manyinsa": "Polycarp Nyang'au Manyinsa",
    "polycarp nyang`au manyinsa": "Polycarp Nyang'au Manyinsa",
    "elvis otieno": "Elvis Otieno Onyango",
    "elvis otieno onyango": "Elvis Otieno Onyango",
    "elvis otieno anyango": "Elvis Otieno Onyango",
    "dickson makenzi kateeti": "Pr. Dickson Kateeti",
    "pr. dickson kateeti": "Pr. Dickson Kateeti",
    "timothy ondigi guto": "Pr. Timothy Guto",
    "guto": "Pr. Timothy Guto",
    "pastor": " ",
}

def normalize_pastor(name: str) -> str:
    cleaned = re.sub(r"\s+", " ", (name or "").strip())
    if not cleaned:
        return ""
    low = cleaned.lower().replace("`", "'")
    if low in PASTOR_ALIASES:
        return PASTOR_ALIASES[low]
    stripped = re.sub(r"^(pr\.?|prt\.?|pastor)\s+", "", low).strip()
    if stripped in PASTOR_ALIASES:
        return PASTOR_ALIASES[stripped]
    return cleaned

def normalize_venue(venue: str) -> str:
    cleaned = re.sub(r"\s+", " ", (venue or "").strip())
    if not cleaned:
        return ""
    low = cleaned.lower()
    if low.startswith("newlife"):
        return "Newlife Nairobi"
    if "remand" in low or "prison" in low or "industrial area" in low:
        return "Nairobi Remand & Industrial Area Prison"
    return cleaned

class MemberRecordViewSet(viewsets.ModelViewSet):
    queryset = MemberRecord.objects.all().order_by('full_name')
    serializer_class = MemberRecordSerializer
    permission_classes = [IsLeadershipReadOnlyOrClerkWrite]
    pagination_class = StandardResultsSetPagination

    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['year_joined', 'joining_method', 'gender', 'transfer_status', 'is_active']
    search_fields = ['full_name', 'member_number', 'phone_number', 'email', 'origin_church', 'officiating_pastor', 'baptism_location']
    ordering_fields = ['full_name', 'year_joined', 'created_at', 'baptism_date']
    ordering = ['full_name']

    def get_queryset(self):
        qs = super().get_queryset()
        baptised_by = (
            self.request.query_params.get('baptised_by')
            or self.request.query_params.get('officiating_pastor')
        )
        if baptised_by and baptised_by != 'All':
            term = baptised_by.strip()
            # Match canonical names and common variants
            core = re.sub(r"^(pr\.?|prt\.?|pastor)\s+", "", term, flags=re.IGNORECASE).strip()
            qs = qs.filter(
                Q(officiating_pastor__iexact=term) |
                Q(officiating_pastor__icontains=core)
            )

        venue = self.request.query_params.get('baptism_location')
        if venue and venue != 'All':
            v = venue.strip()
            low = v.lower()
            if low.startswith('newlife'):
                qs = qs.filter(baptism_location__istartswith='newlife')
            elif 'remand' in low or 'prison' in low or 'industrial area' in low:
                qs = qs.filter(
                    Q(baptism_location__icontains='remand') |
                    Q(baptism_location__icontains='prison') |
                    Q(baptism_location__icontains='industrial area')
                )
            else:
                qs = qs.filter(baptism_location__icontains=v)

        baptism_date = self.request.query_params.get('baptism_date')
        if baptism_date:
            qs = qs.filter(baptism_date=baptism_date)

        has_baptism_date = self.request.query_params.get('has_baptism_date')
        if str(has_baptism_date).lower() == 'true':
            qs = qs.filter(baptism_date__isnull=False)

        ordering = self.request.query_params.get('ordering', '')
        if ordering == '-baptism_date' or self.request.query_params.get('joining_method') == 'Baptism':
            qs = qs.annotate(
                has_complete_baptism=Case(
                    When(
                        Q(baptism_date__isnull=False)
                        & ~Q(officiating_pastor__isnull=True)
                        & ~Q(officiating_pastor__exact='')
                        & ~Q(officiating_pastor__iexact='pastor'),
                        then=Value(0),
                    ),
                    default=Value(1),
                    output_field=IntegerField(),
                )
            ).order_by(
                'has_complete_baptism',
                F('baptism_date').desc(nulls_last=True),
                'full_name',
            )

        return qs

    @action(detail=False, methods=['get'], url_path='baptism-venues')
    def baptism_venues(self, request):
        raw = (
            MemberRecord.objects.filter(joining_method=MethodOfEntry.BAPTISM)
            .exclude(baptism_location__isnull=True)
            .exclude(baptism_location__exact='')
            .values_list('baptism_location', flat=True)
            .distinct()
        )
        venues = sorted({normalize_venue(v) for v in raw if normalize_venue(v)})
        return Response(venues, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'], url_path='baptism-pastors')
    def baptism_pastors(self, request):
        raw = (
            MemberRecord.objects.filter(joining_method=MethodOfEntry.BAPTISM)
            .exclude(officiating_pastor__isnull=True)
            .exclude(officiating_pastor__exact='')
            .values_list('officiating_pastor', flat=True)
            .distinct()
        )
        pastors = sorted({normalize_pastor(p) for p in raw if normalize_pastor(p)})
        return Response(pastors, status=status.HTTP_200_OK)

    @action(detail=False, methods=['delete'], url_path='clear-all')
    def clear_all(self, request):
        with transaction.atomic():
            deleted_count, _ = MemberRecord.objects.all().delete()
        return Response({'deleted': deleted_count}, status=status.HTTP_200_OK)

    @action(detail=False, methods=['post'], url_path='bulk-import')
    def bulk_import(self, request):
        records = request.data.get('records', [])
        raw_replace = request.data.get('replace_all', False)
        replace_all = raw_replace is True or str(raw_replace).strip().lower() == 'true'

        if not isinstance(records, list) or not records:
            return Response({'detail': 'No valid records provided.'}, status=status.HTTP_400_BAD_REQUEST)

        model_fields = {f.name for f in MemberRecord._meta.get_fields()}
        to_create = []

        char_limits = {
            f.name: f.max_length
            for f in MemberRecord._meta.get_fields()
            if getattr(f, 'max_length', None)
        }

        for item in records:
            raw_data = {
                'member_number': str(item.get('member_number') or '').strip(),
                'full_name': str(item.get('full_name') or '').strip(),
                'gender': str(item.get('gender') or 'Male').strip(),
                'date_of_birth': item.get('date_of_birth') or None,
                'citizenship': str(item.get('citizenship') or 'Kenyan').strip(),
                'phone_number': str(item.get('phone_number') or '').strip(),
                'email': str(item.get('email') or '').strip(),
                'father_name': str(item.get('father_name') or '').strip(),
                'mother_name': str(item.get('mother_name') or '').strip(),
                'joining_method': item.get('joining_method', 'Transfer'),
                'home_church': item.get('home_church', 'Newlife SDA Church'),
                'year_joined': str(item.get('year_joined') or '2026'),
                'baptism_date': item.get('baptism_date') or None,
                'officiating_pastor': str(item.get('officiating_pastor') or '').strip(),
                'baptism_location': str(item.get('baptism_location') or '').strip(),
                'last_move_date': item.get('last_move_date') or None,
                'date_joined': item.get('last_move_date') or None,
                'second_reading_date': item.get('last_move_date') or None,
                'transfer_type': item.get('transfer_type', 'Transfer In'),
                'transfer_status': item.get('transfer_status', '2nd Reading / Transfer Granted'),
                'is_active': item.get('is_active', True),
            }
            filtered = {}
            for k, v in raw_data.items():
                if k not in model_fields:
                    continue
                if isinstance(v, str) and k in char_limits and len(v) > char_limits[k]:
                    logger.warning(f"Truncating {k} (len {len(v)} > {char_limits[k]}) for {raw_data.get('full_name')}")
                    v = v[:char_limits[k]]
                filtered[k] = v
            to_create.append(MemberRecord(**filtered))
        try:
            with transaction.atomic():
                if replace_all:
                    MemberRecord.objects.all().delete()
                MemberRecord.objects.bulk_create(to_create, batch_size=500)
        except Exception as exc:
            logger.exception("ACMS bulk_import failed")
            return Response(
                {'detail': f'Bulk import failed: {str(exc)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        return Response({
            'created': len(to_create),
            'replaced': replace_all,
            'total_processed': len(records)
        }, status=status.HTTP_201_CREATED)

class BaptismViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing Baptism Records & Public Applications.
    """
    queryset = BaptismRecord.objects.all().order_by('-created_at')
    serializer_class = BaptismSerializer
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'gender', 'baptism_date']
    search_fields = ['full_name', 'phone', 'email', 'officiating_pastor', 'cbm_minute_no']
    ordering_fields = ['baptism_date', 'full_name', 'created_at']

    def get_permissions(self):
        # Allow open submission for public member portal requests
        if self.action == 'create':
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated(), IsLeadershipReadOnlyOrClerkWrite()]

    def perform_create(self, serializer):
        user = self.request.user if self.request.user.is_authenticated else None
        instance = serializer.save(created_by=user)
        try:
            send_welcome_baptism_notifications(instance)
        except Exception as e:
            logger.warning(f"Failed to dispatch welcome notifications: {str(e)}")

    @action(detail=True, methods=['post'], url_path='send-reminder', permission_classes=[permissions.IsAuthenticated, IsChurchClerk])
    def send_reminder(self, request, pk=None):
        """
        Custom endpoint allowing the Church Clerk to trigger collection notifications.
        """
        baptism = self.get_object()
        try:
            send_certificate_reminder_notifications(baptism)
            return Response(
                {"message": f"Collection reminder sent to {baptism.full_name} via SMS/Email."},
                status=status.HTTP_200_OK
            )
        except Exception as e:
            return Response(
                {"error": f"Failed to send notification: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        
    def _upload_to_google_drive(self, file_obj, folder_name):
        try:
            drive_service = GoogleDriveSyncService()
            drive_service.upload_file(file_obj, folder_name=folder_name)
        except Exception as e:
            logger.warning(f"Google Drive upload failed for {file_obj.name}: {str(e)}")


class ChildDedicationViewSet(viewsets.ModelViewSet):
    """Child Dedications registry."""
    queryset = ChildDedication.objects.all().order_by('-created_at')
    serializer_class = ChildDedicationSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'gender', 'dedication_date']
    search_fields = ['child_name', 'father_name', 'mother_name', 'officiating_pastor', 'phone']
    ordering_fields = ['dedication_date', 'dob', 'child_name', 'created_at']

    def get_permissions(self):
        if self.action in ['create', 'list', 'retrieve']:
            return [AllowAny()]
        return [IsClerkOrPastorOrElder()]

    def get_queryset(self):
        base_qs = ChildDedication.objects.all().order_by(
            F('dedication_date').desc(nulls_last=True),
            '-created_at',
        )
        search = self.request.query_params.get('search', None)
        status_param = self.request.query_params.get('status', None)
        gender_param = self.request.query_params.get('gender', None)

        if search:
            term = search.strip()
            base_qs = base_qs.filter(
                Q(child_name__icontains=term) |
                Q(father_name__icontains=term) |
                Q(mother_name__icontains=term) |
                Q(officiating_pastor__icontains=term) |
                Q(phone__icontains=term)
            )

        if status_param and status_param != 'All':
            base_qs = base_qs.filter(status=status_param)

        if gender_param and gender_param != 'All':
            base_qs = base_qs.filter(gender=gender_param)

        return base_qs

    def perform_create(self, serializer):
        dedication = serializer.save()
        try:
            send_welcome_dedication_notifications(dedication)
        except Exception as e:
            logger.warning(f"Notification dispatch failed: {str(e)}")

    @staticmethod
    def _extract_phones(raw_phone):
        if not raw_phone:
            return []
        # Extract candidate phone numbers from single or dual-parent strings (e.g. "0728.../0724...")
        matches = re.findall(r'\+?\d[\d\s\-]{7,16}', str(raw_phone))
        cleaned = []
        for m in matches:
            digits = re.sub(r'[^\d+]', '', m)
            if len(re.sub(r'\D', '', digits)) >= 9 and digits not in cleaned:
                cleaned.append(digits)
        return cleaned

    @action(
        detail=False,
        methods=['get', 'post'],
        url_path='schedules',
        permission_classes=[IsClerkOrPastorOrElder],
    )
    def schedules(self, request):
        if request.method == 'GET':
            qs = self.get_queryset().filter(dedication_date__isnull=False).order_by('dedication_date')
            serializer = self.get_serializer(qs, many=True)
            return Response(serializer.data)
        return Response(
            {'detail': 'Schedule creation is not configured yet.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    @action(detail=True, methods=['post'], url_path='send-reminder', permission_classes=[IsClerkOrPastorOrElder])
    def send_reminder(self, request, pk=None):
        dedication = self.get_object()
        recipients = self._extract_phones(dedication.phone)
        if not recipients:
            return Response(
                {"error": f"No valid parent phone number found for {dedication.child_name}."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            send_dedication_certificate_reminder_notifications(dedication)
        except Exception as e:
            logger.exception("Failed to send dedication certificate reminder")
            return Response(
                {"error": f"Failed to send reminder notification: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response({
            "message": f"Certificate collection reminder sent to {', '.join(recipients)} for {dedication.child_name}.",
            "recipients": recipients,
        }, status=status.HTTP_200_OK)

    @action(detail=False, methods=['post'], url_path='bulk-send-reminders', permission_classes=[IsClerkOrPastorOrElder])
    def bulk_send_reminders(self, request):
        ids = request.data.get('ids')
        qs = self.get_queryset().filter(status__in=['Certificate Ready', 'Pending Collection'])
        if isinstance(ids, list) and ids:
            qs = qs.filter(id__in=ids)

        sent = []
        skipped = []
        failed = []

        for dedication in qs:
            recipients = self._extract_phones(dedication.phone)
            if not recipients:
                skipped.append({"id": dedication.id, "child_name": dedication.child_name, "reason": "Missing phone"})
                continue
            try:
                send_dedication_certificate_reminder_notifications(dedication)
                sent.append({"id": dedication.id, "child_name": dedication.child_name, "phones": recipients})
            except Exception as e:
                logger.warning(f"Bulk reminder failed for dedication {dedication.id}: {e}")
                failed.append({"id": dedication.id, "child_name": dedication.child_name, "error": str(e)})

        return Response({
            "sent_count": len(sent),
            "skipped_count": len(skipped),
            "failed_count": len(failed),
            "sent": sent,
            "skipped": skipped,
            "failed": failed,
        }, status=status.HTTP_200_OK)


class WeddingNotificationViewSet(viewsets.ModelViewSet):
    """Marriage notifications and officiating roster."""
    serializer_class = WeddingNotificationSerializer
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'create']:
            permission_classes = [IsAuthenticated]
        else:
            permission_classes = [IsClerkOrPastorOrElder]
        return [permission() for permission in permission_classes]

    def get_queryset(self):
        user = self.request.user
        if not user.is_authenticated:
            return WeddingNotification.objects.none()

        role = get_user_role(user)
        leader_roles = ['CLERK', 'CHURCH_CLERK', 'PASTOR', 'ELDER', 'ADMIN']

        is_leader = (
            user.is_superuser 
            or role in leader_roles 
            or user.groups.filter(name__iregex=r'^(clerk|pastor|elder|admin)s?$').exists()
        )

        base_qs = WeddingNotification.objects.select_related('submitted_by').all()

        if is_leader:
            return base_qs.order_by('-id')

        return base_qs.filter(submitted_by=user).order_by('-id')

    def perform_create(self, serializer):
        if self.request.user.is_authenticated:
            wedding = serializer.save(submitted_by=self.request.user)
        else:
            wedding = serializer.save()

        if hasattr(wedding, 'banns_document') and wedding.banns_document:
            try:
                drive_service = GoogleDriveSyncService()
                drive_service.upload_file(wedding.banns_document, folder_name="Wedding Banns & Documents")
            except Exception as e:
                logger.warning(f"Google Drive upload failed for wedding document: {str(e)}")


class DepartmentViewSet(viewsets.ModelViewSet):
    """Church departments master list."""
    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'leader', 'leader_phone']
    ordering_fields = ['name', 'created_at']


class ChurchWorkerViewSet(viewsets.ModelViewSet):
    """Church Workers & Council Phone Contacts management."""
    queryset = ChurchWorker.objects.all()
    serializer_class = ChurchWorkerSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['worker_type', 'department', 'is_active']
    search_fields = ['full_name', 'designation', 'phone_number', 'email']
    ordering_fields = ['full_name', 'designation', 'created_at']

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [IsAuthenticated()]
        return [IsChurchClerk()]


class DepartmentalReportViewSet(viewsets.ModelViewSet):
    """
    Centralized archive for departmental reports with auto-sync to Google Drive.
    """
    queryset = DepartmentalReport.objects.all().select_related('department').order_by('-date')
    serializer_class = DepartmentalReportSerializer
    permission_classes = [IsAuthenticated, DepartmentalReportPermission]
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['department', 'report_type']
    search_fields = ['title', 'department__name']
    ordering_fields = ['date', 'uploaded_at']

    def get_queryset(self):
        user = self.request.user
        role = get_user_role(user)

        viewable_roles = [
            'CLERK', 'CHURCH_CLERK', 
            'PASTOR', 
            'ELDER', 
            'COMMUNICATION', 
            'DEPARTMENT_LEADER', 'DEPT_LEADER', 
            'MEMBER'
        ]

        if user.is_superuser or role in viewable_roles:
            return DepartmentalReport.objects.all().select_related('department').order_by('-date')

        return DepartmentalReport.objects.none()

    def perform_create(self, serializer):
        report = serializer.save()
        if report.file:
            folder_path = f"Departmental Reports/{report.department.name if report.department else 'General'}"
            try:
                drive_service = GoogleDriveSyncService()
                drive_service.upload_file(report.file, folder_name=folder_path)
            except Exception as e:
                logger.warning(f"Report upload to Google Drive failed: {str(e)}")


class BulletinViewSet(viewsets.ModelViewSet):
    """Weekly Sabbath bulletins with thumbnail covers and Google Drive archive."""
    queryset = Bulletin.objects.all().order_by('-sabbath_date')
    serializer_class = BulletinSerializer
    permission_classes = [IsCommunicationOrClerk]
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['sabbath_date', 'whatsapp_sent']
    search_fields = ['title', 'sabbath_date']
    ordering_fields = ['sabbath_date', 'upload_date']

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [AllowAny()]
        return [IsCommunicationOrClerk()]

    def get_queryset(self):
        qs = super().get_queryset()
        year = self.request.query_params.get('year')
        if year:
            qs = qs.filter(sabbath_date__year=year)
        return qs

    def perform_create(self, serializer):
        user = self.request.user if self.request.user.is_authenticated else None
        bulletin = serializer.save(uploaded_by=user)
        if bulletin.file:
            try:
                drive_service = GoogleDriveSyncService()
                drive_service.upload_file(bulletin.file, folder_name="Weekly Bulletins")
            except Exception as e:
                logger.warning(f"Bulletin Google Drive upload failed: {str(e)}")

    @action(detail=True, methods=['get'])
    def whatsapp_payload(self, request, pk=None):
        bulletin = self.get_object()
        formatted_date = bulletin.sabbath_date.strftime('%A, %B %d, %Y')
        file_url = request.build_absolute_uri(bulletin.file.url) if bulletin.file else ""

        message = (
            f"*NEWLIFE SDA CHURCH - WEEKLY BULLETIN*\n"
            f"*Sabbath Date:* {formatted_date}\n"
            f"*Title:* {bulletin.title}\n\n"
            f"Greetings saints! Download this Sabbath's bulletin here:\n"
            f"{file_url}"
        )

        return Response({
            'bulletin_id': bulletin.id,
            'message': message,
            'file_url': file_url,
        })

    @action(detail=True, methods=['post'])
    def mark_whatsapp_sent(self, request, pk=None):
        bulletin = self.get_object()
        bulletin.whatsapp_sent = True
        bulletin.whatsapp_sent_at = timezone.now()
        bulletin.save(update_fields=['whatsapp_sent', 'whatsapp_sent_at'])
        return Response({
            'status': 'marked as sent',
            'whatsapp_sent_at': bulletin.whatsapp_sent_at,
        })


class MeetingViewSet(viewsets.ModelViewSet):
    """Church Business & Board Meetings."""
    queryset = Meeting.objects.all().order_by('-date')
    serializer_class = MeetingSerializer
    permission_classes = [IsClerkOrPastorOrElder]

    @action(detail=True, methods=['get'])
    def attendance_summary(self, request, pk=None):
        meeting = self.get_object()
        total = meeting.attendances.count()
        present = meeting.attendances.filter(status='PR').count()
        absent_apology = meeting.attendances.filter(status='AA').count()
        absent_no_apology = meeting.attendances.filter(status='WA').count()
        
        pct = round((present / total * 100), 2) if total > 0 else 0.0

        return Response({
            'meeting_ref': meeting.meeting_ref,
            'total_logged': total,
            'present': present,
            'absent_apology': absent_apology,
            'absent_no_apology': absent_no_apology,
            'attendance_percentage': f"{pct}%"
        })

    @action(detail=False, methods=['get'])
    def board_attendance_matrix(self, request):
        year = request.query_params.get('year', timezone.now().year)
        members = MeetingAttendance.objects.filter(meeting__date__year=year)\
            .values('member_name', 'department__name')\
            .annotate(
                total_meetings=Count('id'),
                present_count=Count('id', filter=Q(status='PR'))
            )

        matrix = []
        for idx, m in enumerate(members, 1):
            total = m['total_meetings']
            present = m['present_count']
            pct = round((present / total * 100), 2) if total > 0 else 0.0
            matrix.append({
                'sNo': idx,
                'name': m['member_name'],
                'dept': m['department__name'] or 'General Member',
                'total_meetings': total,
                'present_count': present,
                'percentage': f"{pct:.2f}%"
            })

        return Response(matrix)

    @action(detail=False, methods=['post'], url_path='export-attendance-sheet', permission_classes=[IsClerkOrPastorOrElder])
    def export_attendance_sheet(self, request):
        """Export board meeting attendance matrix to Google Sheets."""
        try:
            year = request.data.get('year', timezone.now().year)
            sheets_service = GoogleSheetsSyncService()
            result = sheets_service.export_board_attendance_matrix(year=year)
            return Response({'status': 'success', 'details': result}, status=status.HTTP_200_OK)
        except Exception as e:
            logger.error(f"Google Sheets export failed: {str(e)}")
            return Response({'status': 'error', 'message': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class MeetingAttendanceViewSet(viewsets.ModelViewSet):
    queryset = MeetingAttendance.objects.all().order_by('-recorded_at')
    serializer_class = MeetingAttendanceSerializer
    permission_classes = [IsClerkOrPastorOrElder]


class AttendanceSheetUploadViewSet(viewsets.ModelViewSet):
    queryset = AttendanceSheetUpload.objects.all().order_by('-uploaded_at')
    serializer_class = AttendanceSheetUploadSerializer
    permission_classes = [IsClerkOrPastorOrElder]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        sheet_instance = serializer.save()

        sheet_instance.processed = True
        sheet_instance.save()

        if sheet_instance.file:
            try:
                drive_service = GoogleDriveSyncService()
                drive_service.upload_file(sheet_instance.file, folder_name="Meeting Attendance Sheets")
            except Exception as e:
                logger.warning(f"Attendance sheet Drive upload failed: {str(e)}")

        meeting = sheet_instance.meeting
        total_records = meeting.attendances.count()
        present_records = meeting.attendances.filter(status='PR').count()
        pct = round((present_records / total_records * 100), 2) if total_records > 0 else 0.0

        headers = self.get_success_headers(serializer.data)
        return Response({
            'sheet': serializer.data,
            'message': 'Attendance sheet uploaded and processed.',
            'calculated_attendance_percentage': f"{pct}%",
            'total_attendees': total_records,
            'present_count': present_records
        }, status=status.HTTP_201_CREATED, headers=headers)


class AbsenceApologyViewSet(viewsets.ModelViewSet):
    """Apologies for board/business meeting absences."""
    queryset = AbsenceApology.objects.all().order_by('-submitted_at')
    serializer_class = AbsenceApologySerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        apology = serializer.save()
        MeetingAttendance.objects.update_or_create(
            meeting=apology.meeting,
            member_name=apology.member_name,
            defaults={
                'department': apology.department,
                'status': 'AA'
            }
        )

class DashboardAnalyticsViewSet(viewsets.ViewSet):
    """Deliver core dashboard summary metrics & trend analytics derived from MemberRecord."""
    permission_classes = [IsClerkOrPastorOrElder]

    def list(self, request):
        current_year = timezone.now().year
        today = timezone.localtime(timezone.now()).date()

        try:
            selected_year = int(request.query_params.get('year', current_year))
        except (TypeError, ValueError):
            selected_year = current_year

        event_viewset = EventViewSet()
        event_viewset.request = request
        visible_events = event_viewset.get_queryset()
        upcoming_events_count = visible_events.filter(start_date__gte=today).count()

        active_members_qs = MemberRecord.objects.filter(is_active=True)
        total_active_members = active_members_qs.count()
        total_departments = Department.objects.count()
        total_church_workers = ChurchWorker.objects.filter(is_active=True).count()

        # Use baptism_date (excluding 1800/1899/1900 sentinel dates) for monthly members added
        baptism_dated_qs = active_members_qs.filter(
            baptism_date__isnull=False,
            baptism_date__year__gte=1901,
            baptism_date__year__lte=current_year,
        )

        distinct_years = [
            yr for yr in baptism_dated_qs.values_list('baptism_date__year', flat=True).distinct()
            if yr is not None
        ]
        if distinct_years:
            oldest_year = min(distinct_years)
            available_years = list(range(current_year, oldest_year - 1, -1))
        else:
            available_years = list(range(current_year, 2021, -1))

        members_added_by_month = [0] * 12
        baptisms_by_month = [0] * 12
        transfers_by_month = [0] * 12
        adjustments_by_month = [0] * 12
        transfers_in_counts = [0] * 12
        transfers_out_counts = [0] * 12

        year_added_qs = (
            baptism_dated_qs
            .filter(baptism_date__year=selected_year)
            .annotate(month=TruncMonth('baptism_date'))
            .values('month', 'joining_method', 'transfer_type')
            .annotate(count=Count('id'))
        )

        for entry in year_added_qs:
            if not entry['month']:
                continue
            m_idx = entry['month'].month - 1
            cnt = entry['count'] or 0
            method = entry['joining_method']
            t_type = entry['transfer_type']

            members_added_by_month[m_idx] += cnt
            if method == MethodOfEntry.BAPTISM:
                baptisms_by_month[m_idx] += cnt
            elif method == MethodOfEntry.TRANSFER:
                transfers_by_month[m_idx] += cnt
                if t_type == 'Transfer Out':
                    transfers_out_counts[m_idx] += cnt
                else:
                    transfers_in_counts[m_idx] += cnt
            else:
                # Profession of Faith / ACMS Adjustment
                adjustments_by_month[m_idx] += cnt

        members_added_series = [
            {
                'month': MONTH_NAMES[i],
                'MembersAdded': members_added_by_month[i],
                'Baptism': baptisms_by_month[i],
                'Transfer': transfers_by_month[i],
                'Adjustment': adjustments_by_month[i],
            }
            for i in range(12)
        ]

        baptisms_for_year = sum(baptisms_by_month)
        child_dedications_total = ChildDedication.objects.count()
        pending_transfers = active_members_qs.filter(
            ~Q(transfer_status='2nd Reading / Transfer Granted'),
            transfer_status__isnull=False
        ).count()

        monthly_metrics = [
            {
                'month': MONTH_NAMES[i],
                'MembersAdded': members_added_by_month[i],
                'Baptisms': baptisms_by_month[i],
                'Transfers': transfers_by_month[i],
                'Adjustments': adjustments_by_month[i],
                'TransfersIn': transfers_in_counts[i],
                'TransfersOut': transfers_out_counts[i],
            }
            for i in range(12)
        ]

        return Response({
            'year': selected_year,
            'available_years': available_years,
            'total_active_members': total_active_members,
            'baptisms_ytd': baptisms_for_year,
            'baptisms_selected_year': baptisms_for_year,
            'total_departments': total_departments,
            'total_church_workers': total_church_workers,
            'child_dedications_total': child_dedications_total,
            'pending_transfers': pending_transfers,
            'upcoming_events_count': upcoming_events_count,
            'members_added_series': members_added_series,
            'monthly_metrics': monthly_metrics,
            'membership_transfers': {
                'incoming': sum(transfers_in_counts),
                'outgoing': sum(transfers_out_counts),
                'monthly_incoming': transfers_in_counts,
                'monthly_outgoing': transfers_out_counts,
            },
            'baptism_trends': {
                'year': selected_year,
                'monthly_counts': baptisms_by_month,
            },
            'transfer_trends': {
                'year': selected_year,
                'monthly_counts': transfers_by_month,
            }
        }, status=status.HTTP_200_OK)


class HolyCommunionViewSet(viewsets.ModelViewSet):
    """
    API ViewSet for viewing, creating, updating, and deleting Holy Communion quarterly records.
    """
    queryset = HolyCommunion.objects.all()
    serializer_class = HolyCommunionSerializer
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        queryset = super().get_queryset()
        
        year = self.request.query_params.get('year', None)
        quarter = self.request.query_params.get('quarter', None)

        if year:
            queryset = queryset.filter(year=year)
        if quarter and quarter != 'ALL':
            queryset = queryset.filter(quarter=quarter)

        return queryset

    def perform_create(self, serializer):
        if self.request.user and self.request.user.is_authenticated:
            serializer.save(recorded_by=self.request.user)
        else:
            serializer.save()

    def perform_update(self, serializer):
        serializer.save()


class EventViewSet(viewsets.ModelViewSet):
    serializer_class = EventSerializer
    permission_classes = [RoleBasedEventAccessPermission]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    
    filterset_fields = ['event_type', 'target_audience', 'status', 'is_multi_day']
    search_fields = ['title', 'description', 'venue', 'organizer', 'groom_name', 'bride_name']
    ordering_fields = ['start_date', 'start_time', 'created_at']
    ordering = ['start_date', 'start_time']

    @action(detail=False, methods=['get'], url_path='upcoming', pagination_class=None)
    def upcoming(self, request):
        today = timezone.localtime(timezone.now()).date()
        queryset = self.get_queryset().filter(start_date__gte=today).order_by('start_date', 'start_time')
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    def get_queryset(self):
        user = self.request.user

        if user.is_staff or user.is_superuser:
            return Event.objects.all()

        user_role = get_user_role(user)

        allowed_audiences = [Event.TargetAudience.ALL]

        if user_role in ['CHURCH_CLERK', 'PASTOR']:
            return Event.objects.all()
        elif user_role == 'ELDER':
            allowed_audiences.extend([Event.TargetAudience.ELDERS, Event.TargetAudience.BOARD, Event.TargetAudience.LEADERS])
        elif user_role == 'BOARD_MEMBER':
            allowed_audiences.extend([Event.TargetAudience.BOARD, Event.TargetAudience.LEADERS])
        elif user_role == 'DEPARTMENT_LEADER':
            allowed_audiences.append(Event.TargetAudience.LEADERS)

        timeframe = self.request.query_params.get('timeframe')
        qs = Event.objects.filter(target_audience__in=allowed_audiences)

        if timeframe == 'upcoming':
            qs = qs.filter(start_date__gte=timezone.now().date())

        return qs

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class DepartmentalEventViewSet(viewsets.ModelViewSet):
    """ViewSet for managing Departmental Events."""
    queryset = DepartmentalEvent.objects.all().select_related('department')
    serializer_class = DepartmentalEventSerializer
    permission_classes = [permissions.IsAuthenticated, CanManageDepartmentEvents]
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['department', 'status', 'start_date']
    search_fields = ['title', 'description', 'venue', 'leader_in_charge', 'department__name']
    ordering_fields = ['start_date', 'start_time', 'created_at']
    ordering = ['start_date', 'start_time']

    def get_queryset(self):
        user = self.request.user
        if not user.is_authenticated:
            return DepartmentalEvent.objects.none()

        role = get_user_role(user)
        base_qs = DepartmentalEvent.objects.select_related('department').all()

        if user.is_superuser or role in ['CLERK', 'CHURCH_CLERK', 'PASTOR', 'ELDER', 'ADMIN']:
            return base_qs

        if role in ['DEPT_LEADER', 'DEPARTMENT_LEADER']:
            return base_qs.filter(
                Q(department__leader__icontains=user.get_full_name() or user.username) |
                Q(created_by=user) |
                Q(status=DepartmentalEvent.EventStatus.APPROVED) |
                Q(status=DepartmentalEvent.EventStatus.PROPOSED)
            ).distinct()

        return base_qs.filter(status__in=[
            DepartmentalEvent.EventStatus.APPROVED,
            DepartmentalEvent.EventStatus.ONGOING,
            DepartmentalEvent.EventStatus.COMPLETED
        ])

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    @action(detail=True, methods=['post'], url_path='approve', permission_classes=[IsClerkOrPastorOrElder])
    def approve_event(self, request, pk=None):
        """Action for Clerk/Pastor/Elder to formally approve a proposed event."""
        event = self.get_object()
        event.status = DepartmentalEvent.EventStatus.APPROVED
        event.save()
        return Response({
            'status': 'Approved',
            'message': f"Departmental event '{event.title}' has been approved successfully."
        }, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'], url_path='upcoming')
    def upcoming(self, request):
        """Action to list upcoming approved/proposed departmental events."""
        today = timezone.localtime(timezone.now()).date()
        qs = self.get_queryset().filter(
            start_date__gte=today,
            status__in=[DepartmentalEvent.EventStatus.APPROVED, DepartmentalEvent.EventStatus.PROPOSED]
        ).order_by('start_date', 'start_time')
        serializer = self.get_serializer(qs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class DepartmentalMeetingViewSet(viewsets.ModelViewSet):
    """API ViewSet for managing Departmental Meetings."""
    queryset = DepartmentalMeeting.objects.all().select_related('department')
    serializer_class = DepartmentalMeetingSerializer
    permission_classes = [permissions.IsAuthenticated, IsDepartmentLeaderOrLeadershipForMeeting]
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['department', 'status', 'date']
    search_fields = ['title', 'meeting_ref', 'venue', 'chairperson', 'secretary', 'department__name']
    ordering_fields = ['date', 'start_time', 'created_at']
    ordering = ['-date', '-start_time']

    def get_queryset(self):
        user = self.request.user
        if not user.is_authenticated:
            return DepartmentalMeeting.objects.none()

        role = get_user_role(user)
        base_qs = DepartmentalMeeting.objects.select_related('department').all()

        if user.is_superuser or role in ['CLERK', 'CHURCH_CLERK', 'PASTOR', 'ELDER', 'ADMIN', 'COMMUNICATION']:
            return base_qs

        if role in ['DEPT_LEADER', 'DEPARTMENT_LEADER']:
            return base_qs.filter(
                Q(department__leader__icontains=user.get_full_name() or user.username) |
                Q(created_by=user)
            ).distinct()

        return base_qs

    def perform_create(self, serializer):
        meeting = serializer.save(created_by=self.request.user)

        if hasattr(meeting, 'minutes_file') and meeting.minutes_file:
            try:
                drive_service = GoogleDriveSyncService()
                drive_service.upload_file(meeting.minutes_file, folder_name=f"Meeting Minutes/{meeting.department.name if meeting.department else 'General'}")
            except Exception as e:
                logger.warning(f"Meeting minutes Drive upload failed: {str(e)}")

        members_present_raw = self.request.data.get('members_present')
        if members_present_raw:
            try:
                members_list = json.loads(members_present_raw) if isinstance(members_present_raw, str) else members_present_raw
                attendance_objects = [
                    DepartmentalMeetingAttendance(
                        meeting=meeting,
                        member_name=item.get('name'),
                        status='PR'
                    )
                    for item in members_list if item.get('name')
                ]
                DepartmentalMeetingAttendance.objects.bulk_create(attendance_objects)
            except (json.JSONDecodeError, TypeError, ValueError):
                pass


class DepartmentalMeetingAttendanceViewSet(viewsets.ModelViewSet):
    """API ViewSet for managing attendance records for departmental meetings."""
    queryset = DepartmentalMeetingAttendance.objects.all()
    serializer_class = DepartmentalMeetingAttendanceSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['meeting', 'status']
    search_fields = ['member_name']



class TransferRequestViewSet(viewsets.ModelViewSet):
    queryset = TransferRequest.objects.all()
    serializer_class = TransferRequestSerializer
    permission_classes = [AllowAny]  

    def get_queryset(self):
        queryset = super().get_queryset()
        phone = self.request.query_params.get('phone')
        if phone:
            queryset = queryset.filter(phone_number__icontains=phone.strip())
        return queryset

    @action(detail=False, methods=['get'], url_path='track')
    def track_status(self, request):
        phone = request.query_params.get('phone')
        if not phone:
            return Response(
                {"detail": "Phone number parameter is required."}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        requests = self.get_queryset().filter(phone_number__icontains=phone.strip())
        if not requests.exists():
            return Response(
                {"detail": "No active transfer request found for this phone number."}, 
                status=status.HTTP_404_NOT_FOUND
            )
        
        serializer = self.get_serializer(requests, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class PrayerCellViewSet(viewsets.ModelViewSet):
    queryset = PrayerCell.objects.filter(is_active=True).order_by('zone', 'name')
    serializer_class = PrayerCellSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['zone', 'pastor_in_charge', 'is_active']
    search_fields = ['name', 'leader', 'elder_in_charge', 'phone_number']
    ordering_fields = ['name', 'zone', 'created_at']

    def get_permissions(self):
        # Public directory reads + optional public join submission
        if self.action in ['list', 'retrieve', 'join']:
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated(), IsLeadershipReadOnlyOrClerkWrite()]

    @action(detail=True, methods=['post'], url_path='join', permission_classes=[permissions.AllowAny])
    def join(self, request, pk=None):
        cell = self.get_object()
        # Save to a PrayerCellJoinRequest model if you have one, or validate & log
        return Response(
            {'detail': f'Join request received for {cell.name}.'},
            status=status.HTTP_201_CREATED,
        )

    def get_queryset(self):
        qs = PrayerCell.objects.all().order_by('zone', 'name')
        include_inactive = str(self.request.query_params.get('include_inactive', '')).lower() == 'true'
        if not include_inactive and 'is_active' not in self.request.query_params:
            qs = qs.filter(is_active=True)

        zone = self.request.query_params.get('zone')
        if zone:
            qs = qs.filter(zone__iexact=zone.strip())
        return qs

    def perform_create(self, serializer):
        user = self.request.user if self.request.user.is_authenticated else None
        serializer.save(created_by=user, updated_by=user)

    def perform_update(self, serializer):
        user = self.request.user if self.request.user.is_authenticated else None
        serializer.save(updated_by=user)