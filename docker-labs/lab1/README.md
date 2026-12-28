# Лабораторная работа 1 — базовые команды Docker

Команды приведены для PowerShell/Bash. В этом окружении Docker не установлен, поэтому
команды нужно выполнить на машине с работающим Docker Engine или Docker Desktop.

## 1. Проверка установки

```bash
docker --version
docker compose version
docker run --rm hello-world
```

## 2. Образы

```bash
docker pull ubuntu:22.04
docker pull nginx:latest
docker pull python:3.11-slim
docker pull redis:alpine
docker images
docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}"
docker history ubuntu:22.04
docker rmi redis:alpine
```

## 3. Контейнеры

```bash
docker run -it --rm ubuntu:22.04 bash
# внутри контейнера:
cat /etc/os-release
whoami
exit

docker run -d --name my-nginx -p 8080:80 nginx
docker ps
docker logs my-nginx
docker exec -it my-nginx bash
# внутри nginx-контейнера:
exit
docker stop my-nginx
docker start my-nginx
docker restart my-nginx
```

## 4. Проброс портов

```bash
curl http://localhost:8080
docker run -d --name nginx2 -p 8081:80 nginx
curl http://localhost:8081
docker port my-nginx
```

## 5. Очистка

```bash
docker stop my-nginx nginx2
docker rm my-nginx nginx2
docker rm -f $(docker ps -aq)
docker image prune -a
```

В PowerShell последние две команды выглядят так:

```powershell
docker rm -f $(docker ps -aq)
docker image prune -a
```
