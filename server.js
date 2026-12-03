'use strict';

// Send a file, get a 6-digit code. The file is deleted after one
// successful download or after 10 minutes.
//
// The page, stylesheet, script, and icons live in this file. The host
// runs server.js as a function and does not ship sibling files.

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const { Readable, PassThrough } = require('stream');

const ASSET_B64 = {"/app.js":{"type":"text/javascript; charset=utf-8","b64":"KGZ1bmN0aW9uICgpIHsKICB2YXIgTUFYX0JZVEVTID0gMTAwICogMTAyNCAqIDEwMjQ7CgogIHZhciB0YWJTZW5kID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RhYi1zZW5kJyk7CiAgdmFyIHRhYlJlY2VpdmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGFiLXJlY2VpdmUnKTsKICB2YXIgcGFuZWxTZW5kID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BhbmVsLXNlbmQnKTsKICB2YXIgcGFuZWxSZWNlaXZlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BhbmVsLXJlY2VpdmUnKTsKICB2YXIgZmlsZUlucHV0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZpbGUnKTsKICB2YXIgc2VuZElkbGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2VuZC1pZGxlJyk7CiAgdmFyIHNlbmRQcm9ncmVzcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZW5kLXByb2dyZXNzJyk7CiAgdmFyIHNlbmREb25lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NlbmQtZG9uZScpOwogIHZhciBzZW5kTmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZW5kLW5hbWUnKTsKICB2YXIgc2VuZFN0YXR1cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZW5kLXN0YXR1cycpOwogIHZhciBzZW50TmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzZW50LW5hbWUnKTsKICB2YXIgY29kZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvZGUnKTsKICB2YXIgY29weUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb3B5Jyk7CiAgdmFyIGNvcHlTdGF0dXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29weS1zdGF0dXMnKTsKICB2YXIgYWdhaW5CdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYWdhaW4nKTsKICB2YXIgc2VuZEVycm9yID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NlbmQtZXJyb3InKTsKICB2YXIgcmVjZWl2ZUZvcm0gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVjZWl2ZS1mb3JtJyk7CiAgdmFyIGNvZGVJbnB1dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb2RlLWlucHV0Jyk7CiAgdmFyIGRvd25sb2FkQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Rvd25sb2FkJyk7CiAgdmFyIHJlY2VpdmVTdGF0dXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVjZWl2ZS1zdGF0dXMnKTsKICB2YXIgcmVjZWl2ZUVycm9yID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlY2VpdmUtZXJyb3InKTsKICB2YXIgZnJhbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZG93bmxvYWQtZnJhbWUnKTsKCiAgdmFyIGFjdGl2ZUNvZGUgPSAnJzsKICB2YXIgYnVzeSA9IGZhbHNlOwogIHZhciBjb3B5VGltZXIgPSAwOwoKICBmdW5jdGlvbiBzaG93VGFiKHdoaWNoKSB7CiAgICB2YXIgc2VuZCA9IHdoaWNoID09PSAnc2VuZCc7CiAgICBwYW5lbFNlbmQuaGlkZGVuID0gIXNlbmQ7CiAgICBwYW5lbFJlY2VpdmUuaGlkZGVuID0gc2VuZDsKICAgIHRhYlNlbmQuc2V0QXR0cmlidXRlKCdhcmlhLXNlbGVjdGVkJywgc2VuZCA/ICd0cnVlJyA6ICdmYWxzZScpOwogICAgdGFiUmVjZWl2ZS5zZXRBdHRyaWJ1dGUoJ2FyaWEtc2VsZWN0ZWQnLCBzZW5kID8gJ2ZhbHNlJyA6ICd0cnVlJyk7CiAgfQoKICB0YWJTZW5kLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgZnVuY3Rpb24gKCkgeyBzaG93VGFiKCdzZW5kJyk7IH0pOwogIHRhYlJlY2VpdmUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBmdW5jdGlvbiAoKSB7IHNob3dUYWIoJ3JlY2VpdmUnKTsgfSk7CgogIGZ1bmN0aW9uIHNob3dTZW5kRXJyb3IobWVzc2FnZSkgewogICAgc2VuZEVycm9yLmhpZGRlbiA9ICFtZXNzYWdlOwogICAgc2VuZEVycm9yLnRleHRDb250ZW50ID0gbWVzc2FnZSB8fCAnJzsKICB9CgogIGZ1bmN0aW9uIHNob3dSZWNlaXZlRXJyb3IobWVzc2FnZSkgewogICAgcmVjZWl2ZUVycm9yLmhpZGRlbiA9ICFtZXNzYWdlOwogICAgcmVjZWl2ZUVycm9yLnRleHRDb250ZW50ID0gbWVzc2FnZSB8fCAnJzsKICAgIGlmIChtZXNzYWdlKSByZWNlaXZlU3RhdHVzLnRleHRDb250ZW50ID0gJyc7CiAgfQoKICBmdW5jdGlvbiBzZXRTZW5kVmlldyh2aWV3KSB7CiAgICBzZW5kSWRsZS5oaWRkZW4gPSB2aWV3ICE9PSAnaWRsZSc7CiAgICBzZW5kUHJvZ3Jlc3MuaGlkZGVuID0gdmlldyAhPT0gJ3Byb2dyZXNzJzsKICAgIHNlbmREb25lLmhpZGRlbiA9IHZpZXcgIT09ICdkb25lJzsKICB9CgogIGZpbGVJbnB1dC5hZGRFdmVudExpc3RlbmVyKCdjaGFuZ2UnLCBmdW5jdGlvbiAoKSB7CiAgICB2YXIgZmlsZSA9IGZpbGVJbnB1dC5maWxlcyAmJiBmaWxlSW5wdXQuZmlsZXNbMF07CiAgICBpZiAoIWZpbGUgfHwgYnVzeSkgcmV0dXJuOwogICAgaWYgKGZpbGUuc2l6ZSA+IE1BWF9CWVRFUykgewogICAgICBzaG93U2VuZEVycm9yKCdUaGF0IGZpbGUgaXMgdG9vIGxhcmdlLiBMaW1pdCBpcyAxMDAgTUIuJyk7CiAgICAgIGZpbGVJbnB1dC52YWx1ZSA9ICcnOwogICAgICByZXR1cm47CiAgICB9CgogICAgYnVzeSA9IHRydWU7CiAgICBzaG93U2VuZEVycm9yKCcnKTsKICAgIHNlbmROYW1lLnRleHRDb250ZW50ID0gZmlsZS5uYW1lOwogICAgc2VuZFN0YXR1cy50ZXh0Q29udGVudCA9ICdTZW5kaW5n4oCmJzsKICAgIHNldFNlbmRWaWV3KCdwcm9ncmVzcycpOwoKICAgIHZhciB4aHIgPSBuZXcgWE1MSHR0cFJlcXVlc3QoKTsKICAgIHhoci5vcGVuKCdQT1NUJywgJy9hcGkvc2VuZCcpOwogICAgeGhyLnNldFJlcXVlc3RIZWFkZXIoJ1gtRmlsZW5hbWUnLCBlbmNvZGVVUklDb21wb25lbnQoZmlsZS5uYW1lKSk7CiAgICB4aHIuc2V0UmVxdWVzdEhlYWRlcignQ29udGVudC1UeXBlJywgZmlsZS50eXBlIHx8ICdhcHBsaWNhdGlvbi9vY3RldC1zdHJlYW0nKTsKICAgIHhoci51cGxvYWQub25wcm9ncmVzcyA9IGZ1bmN0aW9uIChldmVudCkgewogICAgICBpZiAoIWV2ZW50Lmxlbmd0aENvbXB1dGFibGUpIHJldHVybjsKICAgICAgdmFyIHBjdCA9IE1hdGgucm91bmQoKGV2ZW50LmxvYWRlZCAvIGV2ZW50LnRvdGFsKSAqIDEwMCk7CiAgICAgIHNlbmRTdGF0dXMudGV4dENvbnRlbnQgPSAnU2VuZGluZ+KApiAnICsgcGN0ICsgJyUnOwogICAgfTsKICAgIHhoci5vbmVycm9yID0gZnVuY3Rpb24gKCkgewogICAgICBidXN5ID0gZmFsc2U7CiAgICAgIHNldFNlbmRWaWV3KCdpZGxlJyk7CiAgICAgIHNob3dTZW5kRXJyb3IoJ0NvdWxkIG5vdCByZWFjaCB0aGUgc2VydmVyLicpOwogICAgfTsKICAgIHhoci5vbmxvYWQgPSBmdW5jdGlvbiAoKSB7CiAgICAgIGJ1c3kgPSBmYWxzZTsKICAgICAgdmFyIGRhdGEgPSB7fTsKICAgICAgdHJ5IHsgZGF0YSA9IEpTT04ucGFyc2UoeGhyLnJlc3BvbnNlVGV4dCk7IH0gY2F0Y2ggKGUpIHsgZGF0YSA9IHt9OyB9CiAgICAgIGlmICh4aHIuc3RhdHVzIDwgMjAwIHx8IHhoci5zdGF0dXMgPj0gMzAwIHx8ICEvXlxkezZ9JC8udGVzdChkYXRhLmNvZGUgfHwgJycpKSB7CiAgICAgICAgc2V0U2VuZFZpZXcoJ2lkbGUnKTsKICAgICAgICBzaG93U2VuZEVycm9yKGRhdGEuZXJyb3IgfHwgJ1VwbG9hZCBmYWlsZWQuIFRyeSBhZ2Fpbi4nKTsKICAgICAgICByZXR1cm47CiAgICAgIH0KICAgICAgYWN0aXZlQ29kZSA9IGRhdGEuY29kZTsKICAgICAgc2VudE5hbWUudGV4dENvbnRlbnQgPSBmaWxlLm5hbWU7CiAgICAgIGNvZGVFbC50ZXh0Q29udGVudCA9IGRhdGEuY29kZTsKICAgICAgY29weUJ0bi50ZXh0Q29udGVudCA9ICdDb3B5JzsKICAgICAgY29weVN0YXR1cy50ZXh0Q29udGVudCA9ICcnOwogICAgICBzZXRTZW5kVmlldygnZG9uZScpOwogICAgfTsKICAgIHhoci5zZW5kKGZpbGUpOwogIH0pOwoKICBmdW5jdGlvbiBmYWxsYmFja0NvcHkodGV4dCkgewogICAgdmFyIGFyZWEgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCd0ZXh0YXJlYScpOwogICAgYXJlYS52YWx1ZSA9IHRleHQ7CiAgICBhcmVhLnNldEF0dHJpYnV0ZSgncmVhZG9ubHknLCAnJyk7CiAgICBhcmVhLnN0eWxlLnBvc2l0aW9uID0gJ2ZpeGVkJzsKICAgIGFyZWEuc3R5bGUudG9wID0gJzAnOwogICAgYXJlYS5zdHlsZS5sZWZ0ID0gJzAnOwogICAgYXJlYS5zdHlsZS5mb250U2l6ZSA9ICcxNnB4JzsKICAgIGFyZWEuc3R5bGUub3BhY2l0eSA9ICcwJzsKICAgIGRvY3VtZW50LmJvZHkuYXBwZW5kQ2hpbGQoYXJlYSk7CiAgICBhcmVhLmZvY3VzKCk7CiAgICBhcmVhLnNlbGVjdCgpOwogICAgYXJlYS5zZXRTZWxlY3Rpb25SYW5nZSgwLCBhcmVhLnZhbHVlLmxlbmd0aCk7CiAgICB2YXIgb2sgPSBmYWxzZTsKICAgIHRyeSB7IG9rID0gZG9jdW1lbnQuZXhlY0NvbW1hbmQoJ2NvcHknKTsgfSBjYXRjaCAoZSkgeyBvayA9IGZhbHNlOyB9CiAgICBhcmVhLnJlbW92ZSgpOwogICAgcmV0dXJuIG9rOwogIH0KCiAgZnVuY3Rpb24gY29weUNvZGUoKSB7CiAgICBpZiAoIS9eXGR7Nn0kLy50ZXN0KGFjdGl2ZUNvZGUpKSByZXR1cm47CiAgICB2YXIgdGV4dCA9IGFjdGl2ZUNvZGU7CiAgICB2YXIgZG9uZSA9IGZ1bmN0aW9uIChvaykgewogICAgICBjb3B5QnRuLnRleHRDb250ZW50ID0gb2sgPyAnQ29waWVkJyA6ICdDb3B5IGZhaWxlZCc7CiAgICAgIGNvcHlTdGF0dXMudGV4dENvbnRlbnQgPSBvayA/ICdDb3BpZWQgJyArIHRleHQgOiAnQ291bGQgbm90IGNvcHkgdGhlIGNvZGUuJzsKICAgICAgY2xlYXJUaW1lb3V0KGNvcHlUaW1lcik7CiAgICAgIGNvcHlUaW1lciA9IHNldFRpbWVvdXQoZnVuY3Rpb24gKCkgewogICAgICAgIGNvcHlCdG4udGV4dENvbnRlbnQgPSAnQ29weSc7CiAgICAgIH0sIDIwMDApOwogICAgfTsKICAgIGlmIChuYXZpZ2F0b3IuY2xpcGJvYXJkICYmIHdpbmRvdy5pc1NlY3VyZUNvbnRleHQpIHsKICAgICAgbmF2aWdhdG9yLmNsaXBib2FyZC53cml0ZVRleHQodGV4dCkudGhlbihmdW5jdGlvbiAoKSB7IGRvbmUodHJ1ZSk7IH0sIGZ1bmN0aW9uICgpIHsKICAgICAgICBkb25lKGZhbGxiYWNrQ29weSh0ZXh0KSk7CiAgICAgIH0pOwogICAgICByZXR1cm47CiAgICB9CiAgICBkb25lKGZhbGxiYWNrQ29weSh0ZXh0KSk7CiAgfQoKICBjb3B5QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgY29weUNvZGUpOwoKICBhZ2FpbkJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGZ1bmN0aW9uICgpIHsKICAgIGFjdGl2ZUNvZGUgPSAnJzsKICAgIGZpbGVJbnB1dC52YWx1ZSA9ICcnOwogICAgY29kZUVsLnRleHRDb250ZW50ID0gJyc7CiAgICBzaG93U2VuZEVycm9yKCcnKTsKICAgIHNldFNlbmRWaWV3KCdpZGxlJyk7CiAgfSk7CgogIGZ1bmN0aW9uIGRpZ2l0c09ubHkoKSB7CiAgICB2YXIgZGlnaXRzID0gY29kZUlucHV0LnZhbHVlLnJlcGxhY2UoL1xEL2csICcnKS5zbGljZSgwLCA2KTsKICAgIGlmIChjb2RlSW5wdXQudmFsdWUgIT09IGRpZ2l0cykgY29kZUlucHV0LnZhbHVlID0gZGlnaXRzOwogICAgZG93bmxvYWRCdG4uZGlzYWJsZWQgPSBkaWdpdHMubGVuZ3RoICE9PSA2OwogIH0KCiAgY29kZUlucHV0LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgZGlnaXRzT25seSk7CgogIGZ1bmN0aW9uIGZyYW1lRXJyb3IoKSB7CiAgICB0cnkgewogICAgICB2YXIgZG9jID0gZnJhbWUuY29udGVudERvY3VtZW50OwogICAgICBpZiAoIWRvYyB8fCAhZG9jLmNvbnRlbnRUeXBlIHx8IGRvYy5jb250ZW50VHlwZS5pbmRleE9mKCdqc29uJykgPT09IC0xKSByZXR1cm4gJyc7CiAgICAgIHZhciBkYXRhID0gSlNPTi5wYXJzZSgoZG9jLmJvZHkgJiYgZG9jLmJvZHkudGV4dENvbnRlbnQpIHx8ICcnKTsKICAgICAgcmV0dXJuIGRhdGEgJiYgZGF0YS5lcnJvciA/IFN0cmluZyhkYXRhLmVycm9yKSA6ICdObyBmaWxlIGZvciB0aGF0IGNvZGUuJzsKICAgIH0gY2F0Y2ggKGUpIHsKICAgICAgcmV0dXJuICcnOwogICAgfQogIH0KCiAgcmVjZWl2ZUZvcm0uYWRkRXZlbnRMaXN0ZW5lcignc3VibWl0JywgZnVuY3Rpb24gKGV2ZW50KSB7CiAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpOwogICAgZGlnaXRzT25seSgpOwogICAgdmFyIGNvZGUgPSBjb2RlSW5wdXQudmFsdWU7CiAgICBpZiAoIS9eXGR7Nn0kLy50ZXN0KGNvZGUpKSB7CiAgICAgIHNob3dSZWNlaXZlRXJyb3IoJ0VudGVyIGEgNi1kaWdpdCBjb2RlLicpOwogICAgICByZXR1cm47CiAgICB9CgogICAgc2hvd1JlY2VpdmVFcnJvcignJyk7CiAgICByZWNlaXZlU3RhdHVzLnRleHRDb250ZW50ID0gJ0NoZWNrIHlvdXIgZG93bmxvYWRzLic7CiAgICBkb3dubG9hZEJ0bi5kaXNhYmxlZCA9IHRydWU7CgogICAgZnJhbWUub25sb2FkID0gZnVuY3Rpb24gKCkgewogICAgICB2YXIgbWVzc2FnZSA9IGZyYW1lRXJyb3IoKTsKICAgICAgaWYgKCFtZXNzYWdlKSByZXR1cm47CiAgICAgIHNob3dSZWNlaXZlRXJyb3IobWVzc2FnZSk7CiAgICAgIGRvd25sb2FkQnRuLmRpc2FibGVkID0gY29kZUlucHV0LnZhbHVlLmxlbmd0aCAhPT0gNjsKICAgIH07CgogICAgZnJhbWUuc3JjID0gJy9hcGkvcmVjZWl2ZS8nICsgY29kZSArICc/cj0nICsgRGF0ZS5ub3coKTsKICB9KTsKCiAgaWYgKCdzZXJ2aWNlV29ya2VyJyBpbiBuYXZpZ2F0b3IpIHsKICAgIG5hdmlnYXRvci5zZXJ2aWNlV29ya2VyLnJlZ2lzdGVyKCcvc3cuanMnKS5jYXRjaChmdW5jdGlvbiAoKSB7fSk7CiAgfQp9KSgpOwo="},"/icon-192.png":{"type":"image/png","b64":"iVBORw0KGgoAAAANSUhEUgAAAMAAAADACAYAAABS3GwHAAACSElEQVR42u3doQ2AQBBFQYqgDCz9d3MWg4eEHrgE3ojXwOaP3mXdt0uqtjiCAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkAAQAI4gACQAJAAkACQANKHzGE9uAUAaAAQA5AFAAEAeAAQA5AGAAAAAEAAAAAQAAAABAACAAAAAEAAAAAQAAAABAACAAAAAEAAAAAQAAAABAACAAAAAEAAAAAQAAAABAACAAAAAEPwfwOwxfTXDBwAC4wdAIAAgAAAQAABAAAAAGgAAIAAAgAAAACAAAAABAIAAAAACAACAAAAABAAAAgAAAAAAwPgBAMDwAQDA+AEAwPgBAMD4AQDA8AEAwPgBAMD4AQDA+AEAwPABAMD4AQDA+AEAwPgBAMDwAQDA+AHwIMP4AQDA+AEAwPABAMD4AQDA+AEAwPgBAMDwAQDA+AEAwPgBAMD4AcgCcD8AsgDcDoAsAHcDIAvAzQBIAnArALIA3AmALAA3AiALwH0ASAJwFwCyANwEgCwA9wAgC8AtAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkAAQAI4gACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJACkd7oBM2WECt3ai+wAAAAASUVORK5CYII="},"/icon-512.png":{"type":"image/png","b64":"iVBORw0KGgoAAAANSUhEUgAAAgAAAAIACAYAAAD0eNT6AAAJZklEQVR42u3WoRWAMBQEwRRBGbH0300sJh48JgXsiGngh8ftuO75AgAtwxEAQAAAAAIAABAAAIAAAAAEAAAgAAAAAQAACAAAQAAAAAIAABAAAIAAAAAEAAAgAAAAAQAACAAAQAAAgAAAAAQAACAAAAABAAAIAABAAAAAAgAAEAAAgAAAAAQAACAAAAABAAAIAABAAAAAAgAAEAAAgAAAAAEAAAgAAEAAAAACAAAQAACAAAAABAAAIAAAAAEAAAgAAEAAAAACAAAQAACAAAAABAAAIAAAAAEAAAIAABAAAIAAAAAEAAAgAAAAAQAACAAAQAAAAAIAABAAAIAAAAAEAAAgAAAAAQAACAAAQAAAAAIAAASAQwCAAAAABAAAIAAAAAEAAAgAAEAAAAACAAAQAACAAAAABAAAIAAAAAEAAAgAAEAAAAACAAAQAAAgABwBAAQAACAAAAABAAAIAABAAAAAAgAAEAAAgAAAAAQAACAAAAABAAAIAABAAAAAAgAAEAAAgAAAAAQAAAgAAEAAAAACAAAQAACAAAAABAAAIAAAAAEAAAgAAEAAAAACAAAQAACAAAAABAAAIAAAAAEAAAgAABAAAIAAAAAEAAAgAAAAAQAACAAAQAAAAAIAABAAAIAAAAAEAAAgAAAAAQAACAAAQAAAAAIAABAAACAAAAABAAAIAABAAAAAAgAAEAAAgAAAAAQAACAAAAABAAAIAABAAAAAAgAAEAAAgAAAzvaz3AEEAFAMABEAAgCIBoAIAAEARANACIAAAMIBIAJAAADRABABIACAaACIABAAQDQAhAAIACAcACIABAAQDQARAAIAiAaACAABAEQDQAiAAADCASACQAAA0QAQASAAgGgAiAAQAEA0AIQACAAgHAAiAAQAEA0AEQACAIgGgAgAAQBEA0AIgAAAwgEgAkAAANEAEAEgAIBoAIgAEABANACEAAgAIBwAIgAEABANABEAAgCIBoAIAAEARANACIAAAMIBIAJAAADRABABIACAaACIABAAQDQAhAAIACAcACIABAAQDQARAAIAiAaACAABAEQDQAiAAADCASACQAAA0QAQASAAgGgAiAAQAEA0AIQACAAgHAAiAAQAEA0AEQACAIgGgAgAAQBEA0AIgAAAwgEgAkAAANEAEAEgAIBoAIgAEABANACEAAgAIBwAIgAEABANABEAAgAEQDQARAAIABAAcb4DBAAgAEQACABAAIgAEACAABABIAAAASAEQAAAAkAEgAAABIAIAAEACAARAAIAEABCAAQABgJEAAgABACIABAACAAQASAAEAAgBEAAIABABIAAQACACAABgAAAEQACAAEAQgAEAAIARAACAAQAiAAEAAgAEAEIAAQAIAQQAAgAQAQgABAAgAhAACAAABGAAEAAAEIAAYAAAEQAAgABACIABAACAEQACAAEAAgBEAAIABABIAAQACACQAAgAEAEgABAAIAQAAGAAAARAAIAAQAiAAHgEAgAEAEIABAAIAQQAAgAQAQgABAAgAhAACAAABGAAEAAAEIAAYAAAEQAAgABAIgABAACABABCAAEACAEEAAIAEAEIAAQAIAIQAAgAAARgABAAABCAAGAAABEAAIAAQCIAAQAAgAQAQLAERAAIAAQACAAwPgjABAAfpRg/BEACADA+CMAEACA4UcAIAAA448AQAAAxh8BgAAAjD8CAAEAGH4EAAIAMP4IAAQAYPwRAAgAwPgjABAAgOFHACAAwPiDAEAAgPEHAYAAAOMPAgABAIYfBAACAIw/AgAEABh/BAD4+YLxRwAgAADDjwBAAADGHwGAAACMPwIAAQAYfwQAAgAw/AgABABg/BEACAAw/iAAEABg/EEAIADA8IMAQACA8QcBgAAA4w8CAAEAxh8EAAIADD8IAAQAGH8QAAgAMP4IABAAYPwRACAAwPAjABAAgPFHACAAAOOPAEAAgPEHAYAAAMMPAgABAMYfBAACAIw/CABA4Bl/EACAADD8IAAAAWD8QQAAAsD4gwAABIDxBwEACADDDwIAEADGHwQAIACMPwgAwPgbfwQAIAAMPwgAQAAYfxAAgAAw/iAAAAFg/EEAAALA8IMAAASA8QcBAAgA4w8CABAAxh8EACAADD8IAEAAGH8QAIAAMP4gAAABYPxBAAD1APCGIACAWAB4PxAAQCwAvB0IACAWAN4NBAAQCgDvBQIAiAWAtwIBAMQCwDuBAABiAeCNQAAAoQDwNiAAgFgAeBcQAEAsALwJCAAgFgDeAwQAEAoA7wACAIgFgDcAAQDEAsD9QQAAsQBwexAAQCgA3BwEABALAPcGAQDEAsCtQQAAsQBwZxAAQCgA3BcEABALALcFAQDEAsBdQQAAsQBwUxAAQCgA3BIEABALAHcEAQDEAsANQQAAsQBwPxAAQCgA3A0EABALADcDAQDEAsC9QAAAsQBwKxAAQCgA3AgEABALAPcBAQDEAsBtQAAAsQBwFxAAQCgA3AMEABALALcAAQDEAsAdQAAAAAIAABAAAIAAAAAEAAAgAAAAAQAACAAAQAAAAAIAABAAAIAAAAAEAAAgAAAAAQAACAAAQAAAgAAAAAQAACAAAAABAAAIAABAAAAAAgAAEAAAgAAAAAQAACAAAAABAAAIAABAAAAAAgAAEAAAgAAAAAEAAAgAAEAAAAACAAAQAACAAAAABAAAIAAAAAEAAAgAAEAAAAACAAAQAACAAAAABAAAIAAAAAEAAALAEQBAAAAAAgAAEAAAgAAAAAQAACAAAAABAAAIAABAAAAAAgAAEAAAgAAAAAQAACAAAAABAAAIAABAAACAAAAABAAAIAAAAAEAAAgAAEAAAAACAAAQAACAAAAABAAAIAAAAAEAAAgAAEAAAAACAAAQAACAAAAAAQAACAAAQAAAAAIAABAAAIAAAAAEAAAgAAAAAQAACAAAQAAAAAIAABAAAIAAAAAEAAAgAAAAAQAAAgAAEAAAgAAAAAQAACAAAAABAAAIAABAAAAAAgAAEAAAgAAAAAQAACAAAAABAAAIAABAAAAAAgAABAAAIAAAAAEAAAgAAEAAAAACAAAQAACAAAAABAAAIAAAAAEAAAgAAEAAAAACAAAQAACAAAAABAAACABHAAABAAAIAABAAAAAAgAAEAAAgAAAAAQAACAAAAABAAAIAABAAAAAAgAAEAAAgAAAAAQAAPDzAal1TgrwR03TAAAAAElFTkSuQmCC"},"/icon-maskable-512.png":{"type":"image/png","b64":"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AIAAAAAEAAAgAAAAAQAACAAAQAAAgAAAAAQAACAAAAABAAAIAABAAAAAAgAAEAAAgAAAAAQAACAAAAABAAAIAABAAAAAAgAAEAAAgAAAAAFgCAAQAACAAAAABAAAIAAAAAEAAAgAAEAAAAACAAAQAACAAAAABAAAIAAAAAEAAAgAAEAAAAACAAAEgBEAQAAAAAIAABAAAIAAAAAEAAAgAAAAAQAACAAAQAAAAAIAABAAAIAAAAAEAAAgAAAAAQAACAAAQAAAgAAAAAQAACAAAAABAAAIAABAAAAAAgAAEAAAgAAAAAQAACAAAAABAAAIAABAAAAAAgAAEAAAgAAAAAEAAAgAAEAAAAACAAAQAACAAAAABAAAIAAAAAEAAAgAAEAAAAACAAAQAACAAAAABAAAIAAAAAEAAAIAABAAAIAAAAAEAAAgAAAAAQAACAAAQAAAAAIAABAAAIAAAAAEAAAgAAAAAQAACAAAQAAAAAIAAASAIQBAAAAAAgAAEAAAgAAAAAQAACAAAAABAAAIAABAAAAAAgAAEAAAgAAAAAQAACAAAAABAAAIAAAQAEYAAAEAAAgAAEAAAAACAAAQAACAAAAABAAAIAAAAAEAAAgAAEAAAAC/egFBnMUToI9lGAAAAABJRU5ErkJggg=="},"/index.html":{"type":"text/html; charset=utf-8","b64":"PCFET0NUWVBFIGh0bWw+CjxodG1sIGxhbmc9ImVuIj4KPGhlYWQ+CiAgPG1ldGEgY2hhcnNldD0idXRmLTgiPgogIDxtZXRhIG5hbWU9InZpZXdwb3J0IiBjb250ZW50PSJ3aWR0aD1kZXZpY2Utd2lkdGgsIGluaXRpYWwtc2NhbGU9MSwgdmlld3BvcnQtZml0PWNvdmVyIj4KICA8bWV0YSBuYW1lPSJ0aGVtZS1jb2xvciIgY29udGVudD0iI2VmZTdkNiI+CiAgPG1ldGEgbmFtZT0iYXBwbGUtbW9iaWxlLXdlYi1hcHAtY2FwYWJsZSIgY29udGVudD0ieWVzIj4KICA8bWV0YSBuYW1lPSJtb2JpbGUtd2ViLWFwcC1jYXBhYmxlIiBjb250ZW50PSJ5ZXMiPgogIDxtZXRhIG5hbWU9ImFwcGxlLW1vYmlsZS13ZWItYXBwLXN0YXR1cy1iYXItc3R5bGUiIGNvbnRlbnQ9ImRlZmF1bHQiPgogIDx0aXRsZT5TZW5kIGEgZmlsZTwvdGl0bGU+CiAgPG1ldGEgbmFtZT0iZGVzY3JpcHRpb24iIGNvbnRlbnQ9IlNlbmQgYSBmaWxlIHdpdGggYSA2LWRpZ2l0IGNvZGUuIE9uZSBkb3dubG9hZC4gRXhwaXJlcyBpbiAxMCBtaW51dGVzLiI+CiAgPGxpbmsgcmVsPSJtYW5pZmVzdCIgaHJlZj0iL21hbmlmZXN0LndlYm1hbmlmZXN0Ij4KICA8bGluayByZWw9Imljb24iIGhyZWY9Ii9pY29uLTE5Mi5wbmciIHR5cGU9ImltYWdlL3BuZyI+CiAgPGxpbmsgcmVsPSJhcHBsZS10b3VjaC1pY29uIiBocmVmPSIvaWNvbi0xOTIucG5nIj4KICA8bGluayByZWw9InN0eWxlc2hlZXQiIGhyZWY9Ii9zdHlsZXMuY3NzIj4KPC9oZWFkPgo8Ym9keT4KICA8bWFpbj4KICAgIDxoZWFkZXI+CiAgICAgIDxoMT5TZW5kIGEgZmlsZTwvaDE+CiAgICAgIDxwIGNsYXNzPSJsZWFkIj5UaGV5IHR5cGUgeW91ciBjb2RlIGFuZCBnZXQgdGhlIGZpbGUuIE9uZSBkb3dubG9hZC4gRXhwaXJlcyBpbiAxMCBtaW51dGVzLjwvcD4KICAgIDwvaGVhZGVyPgoKICAgIDxkaXYgY2xhc3M9InRhYnMiIHJvbGU9InRhYmxpc3QiIGFyaWEtbGFiZWw9IkFjdGlvbnMiPgogICAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgaWQ9InRhYi1zZW5kIiByb2xlPSJ0YWIiIGFyaWEtc2VsZWN0ZWQ9InRydWUiIGFyaWEtY29udHJvbHM9InBhbmVsLXNlbmQiPlNlbmQ8L2J1dHRvbj4KICAgICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGlkPSJ0YWItcmVjZWl2ZSIgcm9sZT0idGFiIiBhcmlhLXNlbGVjdGVkPSJmYWxzZSIgYXJpYS1jb250cm9scz0icGFuZWwtcmVjZWl2ZSI+UmVjZWl2ZTwvYnV0dG9uPgogICAgPC9kaXY+CgogICAgPHNlY3Rpb24gaWQ9InBhbmVsLXNlbmQiIHJvbGU9InRhYnBhbmVsIiBhcmlhLWxhYmVsbGVkYnk9InRhYi1zZW5kIj4KICAgICAgPGRpdiBpZD0ic2VuZC1pZGxlIj4KICAgICAgICA8bGFiZWwgY2xhc3M9ImZpbGUtYnRuIj4KICAgICAgICAgIDxpbnB1dCBpZD0iZmlsZSIgdHlwZT0iZmlsZSI+CiAgICAgICAgICA8c3Bhbj5DaG9vc2UgYSBmaWxlPC9zcGFuPgogICAgICAgIDwvbGFiZWw+CiAgICAgICAgPHAgY2xhc3M9ImhpbnQiPlVwIHRvIDEwMCBNQi48L3A+CiAgICAgIDwvZGl2PgoKICAgICAgPGRpdiBpZD0ic2VuZC1wcm9ncmVzcyIgaGlkZGVuPgogICAgICAgIDxwIGlkPSJzZW5kLW5hbWUiIGNsYXNzPSJmaWxlbmFtZSI+PC9wPgogICAgICAgIDxwIGlkPSJzZW5kLXN0YXR1cyIgcm9sZT0ic3RhdHVzIj5TZW5kaW5n4oCmPC9wPgogICAgICA8L2Rpdj4KCiAgICAgIDxkaXYgaWQ9InNlbmQtZG9uZSIgaGlkZGVuPgogICAgICAgIDxwIGlkPSJzZW50LW5hbWUiIGNsYXNzPSJmaWxlbmFtZSI+PC9wPgogICAgICAgIDxwIGlkPSJjb2RlIiBjbGFzcz0iY29kZSIgYXJpYS1saXZlPSJwb2xpdGUiPjwvcD4KICAgICAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiIgaWQ9ImNvcHkiPkNvcHk8L2J1dHRvbj4KICAgICAgICA8cCBpZD0iY29weS1zdGF0dXMiIGNsYXNzPSJzci1vbmx5IiByb2xlPSJzdGF0dXMiPjwvcD4KICAgICAgICA8cCBjbGFzcz0iaGludCI+UmVhZCB0aGlzIGNvZGUgdG8gdGhlIG90aGVyIHBlcnNvbi48L3A+CiAgICAgICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iIGlkPSJhZ2FpbiIgY2xhc3M9Imdob3N0Ij5TZW5kIGFub3RoZXI8L2J1dHRvbj4KICAgICAgPC9kaXY+CgogICAgICA8cCBpZD0ic2VuZC1lcnJvciIgY2xhc3M9ImVycm9yIiByb2xlPSJhbGVydCIgaGlkZGVuPjwvcD4KICAgIDwvc2VjdGlvbj4KCiAgICA8c2VjdGlvbiBpZD0icGFuZWwtcmVjZWl2ZSIgcm9sZT0idGFicGFuZWwiIGFyaWEtbGFiZWxsZWRieT0idGFiLXJlY2VpdmUiIGhpZGRlbj4KICAgICAgPGZvcm0gaWQ9InJlY2VpdmUtZm9ybSI+CiAgICAgICAgPGxhYmVsIGZvcj0iY29kZS1pbnB1dCI+Ni1kaWdpdCBjb2RlPC9sYWJlbD4KICAgICAgICA8aW5wdXQKICAgICAgICAgIGlkPSJjb2RlLWlucHV0IgogICAgICAgICAgbmFtZT0iY29kZSIKICAgICAgICAgIHR5cGU9InRleHQiCiAgICAgICAgICBpbnB1dG1vZGU9Im51bWVyaWMiCiAgICAgICAgICBwYXR0ZXJuPSJbMC05XXs2fSIKICAgICAgICAgIG1pbmxlbmd0aD0iNiIKICAgICAgICAgIG1heGxlbmd0aD0iNiIKICAgICAgICAgIGF1dG9jb21wbGV0ZT0ib25lLXRpbWUtY29kZSIKICAgICAgICAgIGVudGVya2V5aGludD0iZ28iCiAgICAgICAgICBhdXRvY2FwaXRhbGl6ZT0ibm9uZSIKICAgICAgICAgIGF1dG9jb3JyZWN0PSJvZmYiCiAgICAgICAgICBzcGVsbGNoZWNrPSJmYWxzZSIKICAgICAgICAgIGFyaWEtZGVzY3JpYmVkYnk9InJlY2VpdmUtc3RhdHVzIgogICAgICAgICAgcmVxdWlyZWQKICAgICAgICA+CiAgICAgICAgPGJ1dHRvbiB0eXBlPSJzdWJtaXQiIGlkPSJkb3dubG9hZCIgZGlzYWJsZWQ+RG93bmxvYWQ8L2J1dHRvbj4KICAgICAgPC9mb3JtPgogICAgICA8cCBpZD0icmVjZWl2ZS1zdGF0dXMiIGNsYXNzPSJoaW50IiByb2xlPSJzdGF0dXMiPjwvcD4KICAgICAgPHAgaWQ9InJlY2VpdmUtZXJyb3IiIGNsYXNzPSJlcnJvciIgcm9sZT0iYWxlcnQiIGhpZGRlbj48L3A+CiAgICA8L3NlY3Rpb24+CiAgPC9tYWluPgoKICA8aWZyYW1lIGlkPSJkb3dubG9hZC1mcmFtZSIgbmFtZT0iZG93bmxvYWQtZnJhbWUiIHRpdGxlPSJEb3dubG9hZCI+PC9pZnJhbWU+CiAgPHNjcmlwdCBzcmM9Ii9hcHAuanMiPjwvc2NyaXB0Pgo8L2JvZHk+CjwvaHRtbD4K"},"/manifest.webmanifest":{"type":"application/manifest+json","b64":"ewogICJpZCI6ICIvIiwKICAibmFtZSI6ICJTZW5kIGEgZmlsZSIsCiAgInNob3J0X25hbWUiOiAiU2VuZCIsCiAgImRlc2NyaXB0aW9uIjogIlNlbmQgYSBmaWxlIHdpdGggYSA2LWRpZ2l0IGNvZGUuIE9uZSBkb3dubG9hZC4gRXhwaXJlcyBpbiAxMCBtaW51dGVzLiIsCiAgInN0YXJ0X3VybCI6ICIvIiwKICAic2NvcGUiOiAiLyIsCiAgImRpc3BsYXkiOiAic3RhbmRhbG9uZSIsCiAgImJhY2tncm91bmRfY29sb3IiOiAiI2VmZTdkNiIsCiAgInRoZW1lX2NvbG9yIjogIiNlZmU3ZDYiLAogICJpY29ucyI6IFsKICAgIHsKICAgICAgInNyYyI6ICIvaWNvbi0xOTIucG5nIiwKICAgICAgInNpemVzIjogIjE5MngxOTIiLAogICAgICAidHlwZSI6ICJpbWFnZS9wbmciLAogICAgICAicHVycG9zZSI6ICJhbnkiCiAgICB9LAogICAgewogICAgICAic3JjIjogIi9pY29uLTUxMi5wbmciLAogICAgICAic2l6ZXMiOiAiNTEyeDUxMiIsCiAgICAgICJ0eXBlIjogImltYWdlL3BuZyIsCiAgICAgICJwdXJwb3NlIjogImFueSIKICAgIH0sCiAgICB7CiAgICAgICJzcmMiOiAiL2ljb24tbWFza2FibGUtNTEyLnBuZyIsCiAgICAgICJzaXplcyI6ICI1MTJ4NTEyIiwKICAgICAgInR5cGUiOiAiaW1hZ2UvcG5nIiwKICAgICAgInB1cnBvc2UiOiAibWFza2FibGUiCiAgICB9CiAgXQp9Cg=="},"/styles.css":{"type":"text/css; charset=utf-8","b64":"OnJvb3QgewogIC0tYmc6ICNlZmU3ZDY7CiAgLS1pbms6ICMxYTE4MTQ7CiAgLS1tdXRlZDogIzRhNDUzYzsKICAtLWxpbmU6ICNkOWQwYzA7CiAgLS1wYXBlcjogI2Y3ZjNlYTsKICAtLWFjY2VudDogIzFmNmI0YTsKICAtLWFjY2VudC1wcmVzczogIzE3NGUzNjsKICAtLWRhbmdlcjogIzhkMmYxZjsKICAtLXNhbnM6IHVpLXNhbnMtc2VyaWYsIHN5c3RlbS11aSwgLWFwcGxlLXN5c3RlbSwgIlNlZ29lIFVJIiwgUm9ib3RvLCBIZWx2ZXRpY2EsIEFyaWFsLCBzYW5zLXNlcmlmOwogIC0tc2VyaWY6IHVpLXNlcmlmLCBHZW9yZ2lhLCAiSW93YW4gT2xkIFN0eWxlIiwgUGFsYXRpbm8sIHNlcmlmOwp9CgoqIHsgYm94LXNpemluZzogYm9yZGVyLWJveDsgfQoKaHRtbCwgYm9keSB7CiAgbWFyZ2luOiAwOwogIG1pbi1oZWlnaHQ6IDEwMCU7Cn0KCmJvZHkgewogIGJhY2tncm91bmQ6IHZhcigtLWJnKTsKICBjb2xvcjogdmFyKC0taW5rKTsKICBmb250LWZhbWlseTogdmFyKC0tc2Fucyk7CiAgZm9udC1zaXplOiAxcmVtOwogIGxpbmUtaGVpZ2h0OiAxLjQ1OwogIHBhZGRpbmc6CiAgICBtYXgoMS4yNXJlbSwgZW52KHNhZmUtYXJlYS1pbnNldC10b3ApKQogICAgbWF4KDFyZW0sIGVudihzYWZlLWFyZWEtaW5zZXQtcmlnaHQpKQogICAgbWF4KDEuNXJlbSwgZW52KHNhZmUtYXJlYS1pbnNldC1ib3R0b20pKQogICAgbWF4KDFyZW0sIGVudihzYWZlLWFyZWEtaW5zZXQtbGVmdCkpOwp9CgptYWluIHsKICBtYXgtd2lkdGg6IDI4cmVtOwogIG1hcmdpbjogMCBhdXRvOwp9CgpoMSB7CiAgbWFyZ2luOiAwOwogIGZvbnQtZmFtaWx5OiB2YXIoLS1zZXJpZik7CiAgZm9udC1zaXplOiAyLjFyZW07CiAgZm9udC13ZWlnaHQ6IDYwMDsKICBsZXR0ZXItc3BhY2luZzogLTAuMDNlbTsKICBsaW5lLWhlaWdodDogMS4xOwp9CgoubGVhZCB7CiAgbWFyZ2luOiAwLjZyZW0gMCAwOwogIGNvbG9yOiB2YXIoLS1tdXRlZCk7Cn0KCi50YWJzIHsKICBkaXNwbGF5OiBncmlkOwogIGdyaWQtdGVtcGxhdGUtY29sdW1uczogMWZyIDFmcjsKICBnYXA6IDAuMjVyZW07CiAgbWFyZ2luOiAxLjVyZW0gMCAxLjI1cmVtOwogIHBhZGRpbmc6IDAuMjVyZW07CiAgYmFja2dyb3VuZDogI2U0ZGNjYjsKICBib3JkZXItcmFkaXVzOiAxNHB4Owp9CgoudGFicyBidXR0b24gewogIG1pbi1oZWlnaHQ6IDNyZW07CiAgYm9yZGVyOiAwOwogIGJvcmRlci1yYWRpdXM6IDExcHg7CiAgYmFja2dyb3VuZDogdHJhbnNwYXJlbnQ7CiAgY29sb3I6IHZhcigtLW11dGVkKTsKICBmb250OiA2MDAgMXJlbSB2YXIoLS1zYW5zKTsKICBjdXJzb3I6IHBvaW50ZXI7Cn0KCi50YWJzIGJ1dHRvblthcmlhLXNlbGVjdGVkPSJ0cnVlIl0gewogIGJhY2tncm91bmQ6IHZhcigtLXBhcGVyKTsKICBjb2xvcjogdmFyKC0taW5rKTsKICBib3gtc2hhZG93OiAwIDFweCAycHggcmdiYSgyNiwgMjQsIDIwLCAwLjA4KTsKfQoKbGFiZWwgewogIGRpc3BsYXk6IGJsb2NrOwogIG1hcmdpbi1ib3R0b206IDAuNHJlbTsKICBmb250LXdlaWdodDogNjAwOwp9CgouZmlsZS1idG4gewogIHBvc2l0aW9uOiByZWxhdGl2ZTsKICBkaXNwbGF5OiBmbGV4OwogIG1hcmdpbjogMDsKfQoKLmZpbGUtYnRuIGlucHV0IHsKICBwb3NpdGlvbjogYWJzb2x1dGU7CiAgd2lkdGg6IDFweDsKICBoZWlnaHQ6IDFweDsKICBvdmVyZmxvdzogaGlkZGVuOwogIGNsaXA6IHJlY3QoMCAwIDAgMCk7Cn0KCi5maWxlLWJ0biBzcGFuLApidXR0b24gewogIGZvbnQ6IDYwMCAxcmVtIHZhcigtLXNhbnMpOwogIGJvcmRlci1yYWRpdXM6IDE0cHg7CiAgbWluLWhlaWdodDogMy4yNXJlbTsKICBwYWRkaW5nOiAwLjg1cmVtIDFyZW07CiAgYm9yZGVyOiAwOwogIGN1cnNvcjogcG9pbnRlcjsKICB0b3VjaC1hY3Rpb246IG1hbmlwdWxhdGlvbjsKfQoKLmZpbGUtYnRuIHNwYW4sCiNjb3B5LAojZG93bmxvYWQgewogIGRpc3BsYXk6IGZsZXg7CiAgYWxpZ24taXRlbXM6IGNlbnRlcjsKICBqdXN0aWZ5LWNvbnRlbnQ6IGNlbnRlcjsKICB3aWR0aDogMTAwJTsKICBiYWNrZ3JvdW5kOiB2YXIoLS1hY2NlbnQpOwogIGNvbG9yOiAjZjRmYmY3Owp9CgouZmlsZS1idG4gc3BhbjphY3RpdmUsCiNjb3B5OmFjdGl2ZSwKI2Rvd25sb2FkOmFjdGl2ZSwKI2FnYWluOmFjdGl2ZSB7CiAgYmFja2dyb3VuZDogdmFyKC0tYWNjZW50LXByZXNzKTsKfQoKYnV0dG9uLmdob3N0IHsKICB3aWR0aDogMTAwJTsKICBtYXJnaW4tdG9wOiAwLjVyZW07CiAgYmFja2dyb3VuZDogdHJhbnNwYXJlbnQ7CiAgY29sb3I6IHZhcigtLWluayk7CiAgYm9yZGVyOiAxcHggc29saWQgdmFyKC0tbGluZSk7Cn0KCmJ1dHRvbi5naG9zdDphY3RpdmUgewogIGJhY2tncm91bmQ6ICNlN2RmZDA7Cn0KCmJ1dHRvbjpkaXNhYmxlZCB7CiAgb3BhY2l0eTogMC40NTsKICBjdXJzb3I6IGRlZmF1bHQ7Cn0KCmJ1dHRvbjpmb2N1cy12aXNpYmxlLAouZmlsZS1idG4gaW5wdXQ6Zm9jdXMtdmlzaWJsZSArIHNwYW4sCmlucHV0OmZvY3VzLXZpc2libGUgewogIG91dGxpbmU6IDJweCBzb2xpZCB2YXIoLS1hY2NlbnQpOwogIG91dGxpbmUtb2Zmc2V0OiAzcHg7Cn0KCmlucHV0IHsKICB3aWR0aDogMTAwJTsKICBtYXJnaW4tYm90dG9tOiAwLjc1cmVtOwogIHBhZGRpbmc6IDAuODVyZW0gMC43NXJlbTsKICBib3JkZXI6IDFweCBzb2xpZCB2YXIoLS1saW5lKTsKICBib3JkZXItcmFkaXVzOiAxNHB4OwogIGJhY2tncm91bmQ6IHZhcigtLXBhcGVyKTsKICBjb2xvcjogdmFyKC0taW5rKTsKICBmb250OiA2MDAgMS42cmVtIHZhcigtLXNlcmlmKTsKICBsZXR0ZXItc3BhY2luZzogMC4yOGVtOwogIHRleHQtYWxpZ246IGNlbnRlcjsKICB0ZXh0LWluZGVudDogMC4yOGVtOwp9CgouZmlsZW5hbWUgewogIG1hcmdpbjogMCAwIDAuNzVyZW07CiAgZm9udC13ZWlnaHQ6IDYwMDsKICBvdmVyZmxvdy13cmFwOiBhbnl3aGVyZTsKfQoKLmhpbnQgewogIG1hcmdpbjogMC43NXJlbSAwIDA7CiAgY29sb3I6IHZhcigtLW11dGVkKTsKfQoKLmVycm9yIHsKICBtYXJnaW46IDAuOXJlbSAwIDA7CiAgY29sb3I6IHZhcigtLWRhbmdlcik7CiAgZm9udC13ZWlnaHQ6IDYwMDsKfQoKLmNvZGUgewogIG1hcmdpbjogMCAwIDAuODVyZW07CiAgcGFkZGluZzogMS4xcmVtIDAuNXJlbSAxcmVtOwogIGJvcmRlci1yYWRpdXM6IDE4cHg7CiAgYmFja2dyb3VuZDogdmFyKC0taW5rKTsKICBjb2xvcjogI2Y0ZWZlNDsKICBmb250LWZhbWlseTogdmFyKC0tc2VyaWYpOwogIGZvbnQtc2l6ZTogY2xhbXAoMi4ycmVtLCAxMnZ3LCAzLjI1cmVtKTsKICBmb250LXdlaWdodDogNjAwOwogIGxldHRlci1zcGFjaW5nOiAwLjE2ZW07CiAgdGV4dC1hbGlnbjogY2VudGVyOwogIHRleHQtaW5kZW50OiAwLjE2ZW07CiAgZm9udC12YXJpYW50LW51bWVyaWM6IHRhYnVsYXItbnVtczsKICB1c2VyLXNlbGVjdDogYWxsOwogIC13ZWJraXQtdXNlci1zZWxlY3Q6IGFsbDsKfQoKI3NlbmQtc3RhdHVzIHsKICBtYXJnaW46IDA7CiAgZm9udC13ZWlnaHQ6IDYwMDsKfQoKI2Rvd25sb2FkLWZyYW1lIHsKICBwb3NpdGlvbjogYWJzb2x1dGU7CiAgd2lkdGg6IDA7CiAgaGVpZ2h0OiAwOwogIGJvcmRlcjogMDsKICBvcGFjaXR5OiAwOwp9Cgouc3Itb25seSB7CiAgcG9zaXRpb246IGFic29sdXRlOwogIHdpZHRoOiAxcHg7CiAgaGVpZ2h0OiAxcHg7CiAgcGFkZGluZzogMDsKICBtYXJnaW46IC0xcHg7CiAgb3ZlcmZsb3c6IGhpZGRlbjsKICBjbGlwOiByZWN0KDAsIDAsIDAsIDApOwogIGJvcmRlcjogMDsKfQo="},"/sw.js":{"type":"text/javascript; charset=utf-8","b64":"dmFyIENBQ0hFID0gJ3NlbmQtYS1maWxlLXYxJzsKdmFyIFNIRUxMID0gWycvc3R5bGVzLmNzcycsICcvYXBwLmpzJywgJy9tYW5pZmVzdC53ZWJtYW5pZmVzdCcsICcvaWNvbi0xOTIucG5nJywgJy9pY29uLTUxMi5wbmcnXTsKCnNlbGYuYWRkRXZlbnRMaXN0ZW5lcignaW5zdGFsbCcsIGZ1bmN0aW9uIChldmVudCkgewogIGV2ZW50LndhaXRVbnRpbChjYWNoZXMub3BlbihDQUNIRSkudGhlbihmdW5jdGlvbiAoY2FjaGUpIHsKICAgIHJldHVybiBjYWNoZS5hZGRBbGwoU0hFTEwpOwogIH0pKTsKICBzZWxmLnNraXBXYWl0aW5nKCk7Cn0pOwoKc2VsZi5hZGRFdmVudExpc3RlbmVyKCdhY3RpdmF0ZScsIGZ1bmN0aW9uIChldmVudCkgewogIGV2ZW50LndhaXRVbnRpbChjYWNoZXMua2V5cygpLnRoZW4oZnVuY3Rpb24gKGtleXMpIHsKICAgIHJldHVybiBQcm9taXNlLmFsbChrZXlzLmZpbHRlcihmdW5jdGlvbiAoa2V5KSB7IHJldHVybiBrZXkgIT09IENBQ0hFOyB9KS5tYXAoZnVuY3Rpb24gKGtleSkgewogICAgICByZXR1cm4gY2FjaGVzLmRlbGV0ZShrZXkpOwogICAgfSkpOwogIH0pKTsKICBzZWxmLmNsaWVudHMuY2xhaW0oKTsKfSk7CgpzZWxmLmFkZEV2ZW50TGlzdGVuZXIoJ2ZldGNoJywgZnVuY3Rpb24gKGV2ZW50KSB7CiAgdmFyIHVybCA9IG5ldyBVUkwoZXZlbnQucmVxdWVzdC51cmwpOwogIGlmIChldmVudC5yZXF1ZXN0Lm1ldGhvZCAhPT0gJ0dFVCcgfHwgdXJsLm9yaWdpbiAhPT0gbG9jYXRpb24ub3JpZ2luKSByZXR1cm47CiAgaWYgKHVybC5wYXRobmFtZS5pbmRleE9mKCcvYXBpLycpID09PSAwKSByZXR1cm47CgogIGV2ZW50LnJlc3BvbmRXaXRoKGZldGNoKGV2ZW50LnJlcXVlc3QpLnRoZW4oZnVuY3Rpb24gKHJlcykgewogICAgaWYgKHJlcy5vaykgewogICAgICB2YXIgY29weSA9IHJlcy5jbG9uZSgpOwogICAgICBjYWNoZXMub3BlbihDQUNIRSkudGhlbihmdW5jdGlvbiAoY2FjaGUpIHsKICAgICAgICBjYWNoZS5wdXQoZXZlbnQucmVxdWVzdCwgY29weSk7CiAgICAgIH0pLmNhdGNoKGZ1bmN0aW9uICgpIHt9KTsKICAgIH0KICAgIHJldHVybiByZXM7CiAgfSkuY2F0Y2goZnVuY3Rpb24gKCkgewogICAgcmV0dXJuIGNhY2hlcy5tYXRjaChldmVudC5yZXF1ZXN0KS50aGVuKGZ1bmN0aW9uIChoaXQpIHsKICAgICAgcmV0dXJuIGhpdCB8fCBuZXcgUmVzcG9uc2UoJ09mZmxpbmUuJywgewogICAgICAgIHN0YXR1czogNTAzLAogICAgICAgIGhlYWRlcnM6IHsgJ0NvbnRlbnQtVHlwZSc6ICd0ZXh0L3BsYWluOyBjaGFyc2V0PXV0Zi04JyB9LAogICAgICB9KTsKICAgIH0pOwogIH0pKTsKfSk7Cg=="}};

const ASSETS = Object.create(null);
for (const [route, asset] of Object.entries(ASSET_B64)) {
  ASSETS[route] = {
    type: asset.type,
    body: Buffer.from(asset.b64, 'base64'),
  };
}

const HOST = '0.0.0.0';
const PORT = Number(process.env.PORT) || 3847;
const TTL_MS = Number(process.env.FILE_TTL_MS) || 10 * 60 * 1000;
const MAX_BYTES = Number(process.env.MAX_BYTES) || 100 * 1024 * 1024;
const MAX_FILES = 50;

function prepareDataDir() {
  const candidates = [];
  if (process.env.DATA_DIR) candidates.push(process.env.DATA_DIR);
  else {
    candidates.push(path.join(__dirname, 'data'));
    candidates.push(path.join(os.tmpdir(), 'send-a-file'));
  }
  for (const dir of candidates) {
    try {
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      for (const name of fs.readdirSync(dir)) {
        try {
          fs.unlinkSync(path.join(dir, name));
        } catch {
          // A leftover directory is not a stored upload.
        }
      }
      return dir;
    } catch {
      // This candidate is missing or read-only. Try the next one.
    }
  }
  return null;
}

const DATA_DIR = prepareDataDir();

/** @type {Map<string, { path: string, filename: string, size: number, expiresAt: number, claimed: boolean }>} */
const files = new Map();

function sweep() {
  const now = Date.now();
  for (const [code, entry] of files) {
    const stale = entry.expiresAt <= now && !entry.claimed;
    const abandoned = entry.expiresAt + 2 * 60 * 1000 <= now;
    if (stale || abandoned) remove(code);
  }
}

setInterval(sweep, 2000).unref();

function remove(code) {
  const entry = files.get(code);
  if (!entry) return;
  files.delete(code);
  fs.unlink(entry.path, () => {});
}

function makeCode() {
  for (let i = 0; i < 25; i++) {
    const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
    if (!files.has(code)) return code;
  }
  return null;
}

function safeName(raw) {
  let name = String(raw || '');
  try {
    name = decodeURIComponent(name);
  } catch {
    // Keep the raw header value if it is not valid percent-encoding.
  }
  name = name.replace(/\\/g, '/').split('/').pop() || '';
  name = name.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (!name || name === '.' || name === '..') name = 'file';
  if (name.length > 180) {
    const ext = path.extname(name).slice(0, 32);
    name = name.slice(0, 180 - ext.length) + ext;
  }
  return name;
}

function headerValue(req, name) {
  const value = req.headers[name];
  if (Array.isArray(value)) return value[0] || '';
  return value || '';
}

function contentDisposition(filename) {
  const ascii = filename.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '_');
  const encoded = encodeURIComponent(filename).replace(
    /['()*]/g,
    (ch) => '%' + ch.charCodeAt(0).toString(16).toUpperCase()
  );
  return "attachment; filename=\"" + ascii + "\"; filename*=UTF-8''" + encoded;
}

function sendJson(res, status, obj) {
  if (res.headersSent || res.writableEnded) return;
  const body = Buffer.from(JSON.stringify(obj));
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function handleSend(req, res) {
  if (!DATA_DIR) {
    sendJson(res, 503, { error: 'Could not store that file.' });
    req.resume();
    return;
  }
  if (files.size >= MAX_FILES) {
    sendJson(res, 503, { error: 'The server is full. Try again in a few minutes.' });
    req.destroy();
    return;
  }

  const declared = headerValue(req, 'content-length');
  if (declared) {
    const n = Number(declared);
    if (!Number.isInteger(n) || n < 0) {
      sendJson(res, 400, { error: 'Upload failed. Try again.' });
      req.resume();
      return;
    }
    if (n > MAX_BYTES) {
      sendJson(res, 413, { error: 'That file is too large. Limit is 100 MB.' });
      req.destroy();
      return;
    }
  }

  const filename = safeName(headerValue(req, 'x-filename') || 'file');
  const tmp = path.join(DATA_DIR, crypto.randomBytes(16).toString('hex'));
  const out = fs.createWriteStream(tmp, { flags: 'w', mode: 0o600 });
  let received = 0;
  let aborted = false;

  const fail = (status, error) => {
    if (aborted) return;
    aborted = true;
    sendJson(res, status, { error });
    fs.unlink(tmp, () => {});
    out.destroy();
    // Answer first, then drop the rest of the upload. Destroying the
    // socket in the same turn can discard the response.
    setImmediate(() => {
      req.destroy();
    });
  };

  req.on('data', (chunk) => {
    if (aborted) return;
    received += chunk.length;
    if (received > MAX_BYTES) {
      req.pause();
      fail(413, 'That file is too large. Limit is 100 MB.');
      return;
    }
    if (!out.write(chunk)) req.pause();
  });

  out.on('drain', () => {
    if (!aborted) req.resume();
  });

  req.on('error', () => fail(400, 'Upload failed. Try again.'));
  out.on('error', () => fail(500, 'Could not store that file.'));
  req.on('aborted', () => {
    if (aborted) return;
    aborted = true;
    out.destroy();
    fs.unlink(tmp, () => {});
  });

  req.on('end', () => {
    if (aborted) return;
    out.end((err) => {
      if (aborted) return;
      if (err) {
        fail(500, 'Could not store that file.');
        return;
      }
      const code = makeCode();
      if (!code) {
        fs.unlink(tmp, () => {});
        sendJson(res, 503, { error: 'The server is full. Try again in a few minutes.' });
        return;
      }
      files.set(code, {
        path: tmp,
        filename,
        size: received,
        expiresAt: Date.now() + TTL_MS,
        claimed: false,
      });
      sendJson(res, 201, { code });
    });
  });
}

function handleReceive(req, res, code) {
  if (!/^\d{6}$/.test(code)) {
    sendJson(res, 400, { error: 'Enter a 6-digit code.' });
    return;
  }

  const entry = files.get(code);
  if (!entry || entry.expiresAt <= Date.now()) {
    if (entry) remove(code);
    sendJson(res, 404, { error: 'No file for that code.' });
    return;
  }
  if (entry.claimed) {
    sendJson(res, 410, { error: 'That file was already downloaded.' });
    return;
  }

  entry.claimed = true;
  fs.stat(entry.path, (err, st) => {
    if (err || !st.isFile()) {
      remove(code);
      sendJson(res, 404, { error: 'No file for that code.' });
      return;
    }

    let finished = false;
    const release = () => {
      if (!finished && files.get(code) === entry) entry.claimed = false;
    };
    const done = () => {
      if (finished) return;
      finished = true;
      remove(code);
    };

    res.writeHead(200, {
      'Content-Type': 'application/octet-stream',
      'Content-Length': st.size,
      'Content-Disposition': contentDisposition(entry.filename),
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });

    const stream = fs.createReadStream(entry.path);
    stream.on('error', () => {
      if (!res.headersSent) sendJson(res, 500, { error: 'Could not read that file.' });
      else if (!finished) res.destroy();
      release();
    });
    res.on('finish', done);
    res.on('close', () => {
      if (res.writableFinished) done();
      else release();
    });
    stream.pipe(res);
  });
}

function serveStatic(req, res, pathname) {
  if (pathname.includes('\0')) {
    sendJson(res, 404, { error: 'Not found.' });
    return;
  }
  let rel = pathname;
  if (rel === '/favicon.ico') rel = '/icon-192.png';
  if (rel === '/') rel = '/index.html';
  const asset = ASSETS[rel];
  if (!asset) {
    sendJson(res, 404, { error: 'Not found.' });
    return;
  }
  const headers = {
    'Content-Type': asset.type,
    'Content-Length': asset.body.length,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': rel === '/index.html' || rel === '/sw.js' ? 'no-cache' : 'public, max-age=300',
  };
  if (rel === '/index.html') {
    headers['Content-Security-Policy'] = "default-src 'self'; style-src 'self'; script-src 'self'; frame-src 'self'; form-action 'self'; base-uri 'none'";
    headers['Referrer-Policy'] = 'no-referrer';
  }
  res.writeHead(200, headers);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  res.end(asset.body);
}

function dispatch(req, res) {
  let url;
  try {
    url = new URL(req.url, 'http://localhost');
  } catch {
    sendJson(res, 400, { error: 'Bad request.' });
    return;
  }

  const pathname = url.pathname;

  if (req.method === 'POST' && pathname === '/api/send') {
    handleSend(req, res);
    return;
  }

  const receive = pathname.match(/^\/api\/receive\/([^/]+)$/);
  if (receive && (req.method === 'GET' || req.method === 'HEAD')) {
    let code = receive[1];
    try {
      code = decodeURIComponent(code);
    } catch {
      sendJson(res, 400, { error: 'Enter a 6-digit code.' });
      return;
    }
    if (req.method === 'HEAD') {
      const entry = /^\d{6}$/.test(code) ? files.get(code) : null;
      if (!entry || entry.claimed || entry.expiresAt <= Date.now()) {
        sendJson(res, 404, { error: 'No file for that code.' });
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'application/octet-stream',
        'Content-Length': entry.size,
        'Content-Disposition': contentDisposition(entry.filename),
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end();
      return;
    }
    handleReceive(req, res, code);
    return;
  }

  if (pathname === '/api' || pathname.startsWith('/api/')) {
    sendJson(res, 404, { error: 'Not found.' });
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    res.end();
    return;
  }

  serveStatic(req, res, pathname);
}

function isWebRequest(value) {
  return Boolean(
    value
    && typeof value.url === 'string'
    && value.headers
    && typeof value.headers.get === 'function'
    && /^https?:/i.test(value.url)
  );
}

function nodeRequestFromWeb(request) {
  const url = new URL(request.url);
  const req = request.body ? Readable.fromWeb(request.body) : Readable.from([]);
  req.method = request.method || 'GET';
  req.url = url.pathname + url.search;
  req.headers = Object.create(null);
  request.headers.forEach((value, key) => {
    req.headers[key] = value;
  });
  if (request.signal) {
    if (request.signal.aborted) req.destroy();
    else {
      request.signal.addEventListener('abort', () => {
        req.emit('aborted');
        req.destroy();
      }, { once: true });
    }
  }
  return req;
}

function captureResponse() {
  const stream = new PassThrough();
  let statusCode = 200;
  let headerMap = {};
  let headersSent = false;
  let markStarted = function () {};
  const started = new Promise((resolve) => {
    markStarted = resolve;
  });

  function begin(code, hdrs) {
    if (headersSent) return;
    statusCode = code || 200;
    headerMap = hdrs || {};
    headersSent = true;
    markStarted();
  }

  stream.writeHead = (code, hdrs) => {
    begin(code, hdrs);
    return stream;
  };
  const end = stream.end.bind(stream);
  stream.end = (...args) => {
    begin(statusCode, headerMap);
    return end(...args);
  };
  Object.defineProperty(stream, 'headersSent', {
    get() { return headersSent; },
  });
  return {
    res: stream,
    done: started.then(() => ({ statusCode, headerMap, stream })),
  };
}

async function invoke(request) {
  const req = nodeRequestFromWeb(request);
  const captured = captureResponse();
  try {
    dispatch(req, captured.res);
  } catch {
    if (!captured.res.headersSent) {
      sendJson(captured.res, 500, { error: 'Something went wrong.' });
    }
  }
  const result = await captured.done;
  const headers = new Headers();
  for (const [key, value] of Object.entries(result.headerMap)) {
    if (value == null) continue;
    headers.set(key, Array.isArray(value) ? value.join(', ') : String(value));
  }
  const head = request.method === 'HEAD' || result.statusCode === 204 || result.statusCode === 304;
  const body = head ? null : Readable.toWeb(result.stream);
  return new Response(body, { status: result.statusCode, headers });
}

async function safeInvoke(request) {
  try {
    if (!isWebRequest(request)) {
      return new Response(JSON.stringify({ error: 'Bad request.' }), {
        status: 400,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      });
    }
    return await invoke(request);
  } catch {
    return new Response(JSON.stringify({ error: 'Something went wrong.' }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }
}

function entry(req, res) {
  if (res && typeof res.writeHead === 'function' && !isWebRequest(req)) {
    dispatch(req, res);
    return;
  }
  return safeInvoke(req);
}

module.exports = entry;
module.exports.GET = safeInvoke;
module.exports.POST = safeInvoke;
module.exports.HEAD = safeInvoke;
module.exports.fetch = safeInvoke;
module.exports.default = entry;

const hosted = Boolean(process.env.VERCEL || process.env.CURSOR_APP_ID);
if (require.main === module && !hosted) {
  const server = http.createServer((req, res) => {
    req.on('error', () => {});
    res.on('error', () => {});
    dispatch(req, res);
  });
  server.requestTimeout = 15 * 60 * 1000;
  server.headersTimeout = 60 * 1000;
  server.on('error', (err) => {
    console.error(err.message);
    process.exit(1);
  });
  server.listen(PORT, HOST, () => {
    console.log('Listening on ' + HOST + ':' + PORT);
  });
}
