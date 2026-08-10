from rest_framework.pagination import PageNumberPagination


class DefaultPagination(PageNumberPagination):
    """Pagination default seluruh API. Client boleh minta page_size lebih besar
    (misal buat data chart), tapi dibatasi max supaya gak disalahgunakan."""
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 200
