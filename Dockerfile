FROM python:3.14-slim
WORKDIR /srv
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd --create-home mukti && mkdir /data && chown mukti /data
COPY community.py xlsx_io.py qr_svg.py app.py ai.py schema.sql ./
COPY static static
COPY knowledge knowledge
USER mukti
ENV MUKTI_DB=/data/mukti.db
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD ["python","-c","from urllib.request import urlopen; urlopen('http://127.0.0.1:8000/health',timeout=3).close()"]
CMD ["uvicorn","app:app","--host","0.0.0.0","--port","8000","--no-access-log"]
