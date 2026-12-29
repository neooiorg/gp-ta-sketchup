FROM python:3.13-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
RUN pip install --no-cache-dir Flask==3.1.3 "psycopg[binary]==3.3.11" gunicorn==27.0.1
COPY cloud.py server.py skp_reader.py requirements.txt Doc-SKP.cmd index.html *.js *.css ./
COPY master/ ./master/
COPY vendor/ ./vendor/
USER 65534:65534
EXPOSE 8000
CMD ["sh","-ec","python cloud.py && exec gunicorn -b 0.0.0.0:8000 --workers 2 --threads 4 --timeout 60 cloud:app"]
