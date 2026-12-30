FROM python:3.13-slim AS reader
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
RUN pip install --no-cache-dir Flask==3.1.3 gunicorn==27.0.1 numpy==2.6.0 skppy==0.10.0 mapbox-earcut==2.1.0
COPY portable_reader.py reader_service.py ./
RUN mkdir -p /run/skp && chown 65534:65534 /run/skp
USER 65534:65534
CMD ["gunicorn","-b","unix:/run/skp/reader.sock","--workers","1","--threads","3","--timeout","95","reader_service:app"]

FROM python:3.13-slim AS web
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
RUN pip install --no-cache-dir Flask==3.1.3 "psycopg[binary]==3.3.11" gunicorn==27.0.1
COPY cloud.py server.py skp_reader.py portable_reader.py requirements.txt Doc-SKP.cmd index.html *.js *.css ./
COPY master/ ./master/
COPY vendor/ ./vendor/
RUN mkdir -p /run/skp && chown 65534:65534 /run/skp
USER 65534:65534
EXPOSE 8000
CMD ["sh","-ec","python cloud.py && exec gunicorn -b 0.0.0.0:8000 --workers 2 --threads 4 --timeout 110 cloud:app"]
