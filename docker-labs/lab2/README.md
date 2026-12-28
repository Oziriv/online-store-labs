# Лабораторная работа 2 — Dockerfile, слои и оптимизация

Все команды выполняются из каталога `docker-labs/lab2`.

## Flask: базовый и оптимизированный образы

```bash
docker build -t myflask:v1 .
docker run -d --name flask-app -p 5000:5000 myflask:v1
curl http://localhost:5000
curl http://localhost:5000/health
docker logs flask-app

docker build -f Dockerfile.optimized -t myflask:optimized .
docker images | grep myflask
docker run -d --name flask-app-optimized -p 5001:5000 myflask:optimized
curl http://localhost:5001/health
```

Оба образа слушают порт `5000`. В оптимизированном образе используется базовый слой
`python:3.11-slim`, установка без кэша pip и пользователь `appuser`.

## Go: multi-stage сборка

```bash
cd go-app
docker build -t golab:multistage .
docker run -d --name golab -p 8080:8080 golab:multistage
curl http://localhost:8080
curl http://localhost:8080/health
docker image inspect golab:multistage --format "{{.Size}}"
```

В первом stage выполняется компиляция статического бинарника, во второй stage
копируется только готовый бинарник и сертификаты. Итоговый образ не содержит компилятора Go.
