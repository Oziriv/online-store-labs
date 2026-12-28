#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

say() {
  printf '\n=== %s ===\n' "$*"
}

run() {
  printf '\n$ %s\n' "$*"
  "$@"
}

case "${1:-}" in
  lab1-containers)
    say "Проверка установки Docker"
    run docker --version
    run docker compose version

    say "Загрузка образов"
    run docker pull -q ubuntu:22.04
    run docker pull -q nginx:latest
    run docker pull -q python:3.11-slim
    run docker pull -q redis:alpine
    printf '\n$ docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}" | grep -E "ubuntu|nginx|python|redis"\n'
    docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}" | grep -E '^(REPOSITORY|ubuntu|nginx|python|redis)[[:space:]]'

    say "Запуск Ubuntu и Nginx"
    run docker run --rm ubuntu:22.04 bash -lc 'cat /etc/os-release | head -n 4; echo "user: $(whoami)"'
    docker rm -f my-nginx >/dev/null 2>&1 || true
    run docker run -d --name my-nginx -p 8080:80 nginx
    run docker ps --format "table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}"
    run curl -sS -D - -o /dev/null http://localhost:8080
    run docker logs my-nginx
    ;;

  lab1-ports)
    say "Проброс портов"
    if ! docker ps --format '{{.Names}}' | grep -qx my-nginx; then
      docker rm -f my-nginx >/dev/null 2>&1 || true
      run docker run -d --name my-nginx -p 8080:80 nginx
    fi
    docker rm -f nginx2 >/dev/null 2>&1 || true
    run docker run -d --name nginx2 -p 8081:80 nginx
    run docker ps --format "table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}"
    run curl -sS -D - -o /dev/null http://localhost:8080
    run curl -sS -D - -o /dev/null http://localhost:8081
    run docker port my-nginx

    say "Остановка и удаление контейнеров"
    run docker stop my-nginx nginx2
    run docker rm my-nginx nginx2
    run docker ps -a --format "table {{.Names}}\t{{.Image}}\t{{.Status}}"
    ;;

  lab2-flask)
    cd "$ROOT/docker-labs/lab2"
    say "Базовый Dockerfile для Flask"
    run docker build -q -t myflask:v1 .
    run docker images myflask --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}"
    docker rm -f flask-app >/dev/null 2>&1 || true
    run docker run -d --name flask-app -p 5000:5000 myflask:v1
    for _ in $(seq 1 30); do
      if curl -fsS http://localhost:5000/health >/dev/null 2>&1; then break; fi
      sleep 1
    done
    run curl -sS http://localhost:5000
    printf '\n'
    run curl -sS http://localhost:5000/health
    printf '\n'
    run docker logs flask-app
    run docker stop flask-app
    run docker rm flask-app
    ;;

  lab2-optimized)
    cd "$ROOT/docker-labs/lab2"
    say "Оптимизированный Dockerfile: python:3.11-slim и appuser"
    run docker build -q -f Dockerfile.optimized -t myflask:optimized .
    run docker images myflask --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}"
    docker rm -f flask-app-optimized >/dev/null 2>&1 || true
    run docker run -d --name flask-app-optimized -p 5001:5000 myflask:optimized
    for _ in $(seq 1 30); do
      if curl -fsS http://localhost:5001/health >/dev/null 2>&1; then break; fi
      sleep 1
    done
    run curl -sS http://localhost:5001/health
    printf '\n'
    run docker exec flask-app-optimized id
    run docker stop flask-app-optimized
    run docker rm flask-app-optimized
    ;;

  lab2-go)
    cd "$ROOT/docker-labs/lab2/go-app"
    say "Multi-stage сборка Go-приложения"
    run docker build -q -t golab:multistage .
    run docker images golab --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}"
    docker rm -f golab >/dev/null 2>&1 || true
    run docker run -d --name golab -p 18080:8080 golab:multistage
    for _ in $(seq 1 30); do
      if curl -fsS http://localhost:18080/health >/dev/null 2>&1; then break; fi
      sleep 1
    done
    run curl -sS http://localhost:18080
    printf '\n'
    run curl -sS http://localhost:18080/health
    printf '\n'
    run docker stop golab
    run docker rm golab
    ;;

  compose)
    say "Docker Compose: Express + MySQL + Adminer + Mailpit"
    printf '\n$ docker compose up -d --build\n'
    if docker compose up -d --build > ci/logs/compose-build.log 2>&1; then
      echo "Exit code: 0"
    else
      code=$?
      echo "Exit code: $code"
      tail -n 40 ci/logs/compose-build.log
      exit "$code"
    fi
    tail -n 12 ci/logs/compose-build.log

    for _ in $(seq 1 60); do
      code="$(curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/health || true)"
      if [ "$code" = "200" ]; then break; fi
      sleep 3
    done

    run docker compose ps
    run curl -sS http://localhost:3000/health
    printf '\n\n'
    printf '$ curl -sS http://localhost:3000/api/products | python3 (сводка)\n'
    curl -sS http://localhost:3000/api/products | python3 -c '
import json, sys
data = json.load(sys.stdin)
print("Получено товаров:", len(data))
for product in data:
    print("  #{} {} — {} ₽, склад: {}".format(product["id"], product["name"], product["price"], product["stock_quantity"]))
'
    printf '\n$ curl -sS -X POST http://localhost:3000/api/users/login (сокращённый вывод)\n'
    curl -sS -X POST http://localhost:3000/api/users/login -H 'Content-Type: application/json' -d '{"email":"admin@online-store.local","password":"Admin12345"}' | python3 -c '
import json, sys
data = json.load(sys.stdin)
print(json.dumps({"user": data["user"], "token": data["token"][:24] + "…"}, ensure_ascii=False, indent=2))
'
    run docker compose logs --tail=12 app
    run docker compose down -v
    ;;

  *)
    echo "Unknown demo: ${1:-}" >&2
    exit 2
    ;;
esac
