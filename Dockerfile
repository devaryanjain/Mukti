FROM python:3.14-slim
WORKDIR /srv
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd --create-home mukti && mkdir /data && chown mukti /data
COPY app.py ai.py schema.sql ./
COPY static static
COPY knowledge knowledge
USER mukti
ENV MUKTI_DB=/data/mukti.db
EXPOSE 8000
CMD ["uvicorn","app:app","--host","0.0.0.0","--port","8000","--no-access-log"]
