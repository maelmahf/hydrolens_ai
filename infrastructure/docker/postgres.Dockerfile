# PostgreSQL 17 remains supported through 2029; use its current minor + Debian extension packages.
ARG BASE_IMAGE=postgres:17-bookworm@sha256:1eff563f6c868b9b433566e9f3cf6e5c79fbd3b95bf70ec7277d376cdbfc50d7
FROM ${BASE_IMAGE} AS builder
ARG PGVECTOR_REF=5ffa949c3f286ec8fe3b37ec4c17dd24d2522afc
RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential ca-certificates curl postgresql-server-dev-17 \
    && curl --fail --location --retry 3 "https://github.com/pgvector/pgvector/archive/${PGVECTOR_REF}.tar.gz" -o /tmp/vector.tar.gz \
    && mkdir /tmp/vector && tar -xzf /tmp/vector.tar.gz -C /tmp/vector --strip-components=1 \
    && make -C /tmp/vector OPTFLAGS="" \
    && make -C /tmp/vector install
FROM ${BASE_IMAGE}
RUN apt-get update \
    && apt-get install -y --no-install-recommends postgresql-17-postgis-3 postgresql-17-postgis-3-scripts \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /backups && chown 10001:10001 /backups
COPY --from=builder /usr/lib/postgresql/17/lib/vector.so /usr/lib/postgresql/17/lib/vector.so
COPY --from=builder /usr/share/postgresql/17/extension/vector* /usr/share/postgresql/17/extension/
COPY infrastructure/docker/init-extensions.sql /docker-entrypoint-initdb.d/10-extensions.sql
