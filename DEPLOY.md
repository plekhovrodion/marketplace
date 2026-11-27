# Развёртывание на VPS

Итоги звонков хранятся в SQLite на сервере, вход по логину и паролю, у каждого оператора свой логин. Изменения коллег подтягиваются раз в 8 секунд.

## Что нужно
- VPS с Ubuntu (1 ГБ памяти хватает), Docker и git: `curl -fsSL https://get.docker.com | sh`
- домен, направленный на IP сервера (HTTPS обязателен: пароли и контакты компаний)
- доступ сервера к закрытому репозиторию: deploy key (`ssh-keygen -t ed25519`, публичную часть добавить в Settings → Deploy keys репозитория, только чтение)

## Первый запуск

```bash
git clone git@github.com:ВЛАДЕЛЕЦ/ИМЯ.git obzvon && cd obzvon
ADMIN_LOGIN=admin ADMIN_PASSWORD='длинный-пароль' ADMIN_NAME='Администратор' docker compose up -d --build
```

Приложение слушает порт 5178, база лежит в томе `obzvon-data`.

## HTTPS через Caddy

```bash
apt install -y caddy
cat > /etc/caddy/Caddyfile <<'CADDY'
obzvon.example.com {
    reverse_proxy 127.0.0.1:5178
}
CADDY
systemctl reload caddy
```

После этого закройте порт 5178 от внешнего мира (`ufw allow 22,80,443/tcp && ufw enable`). Docker публикует порты в обход ufw, поэтому в `docker-compose.yml` замените `"5178:5178"` на `"127.0.0.1:5178:5178"`.

## Обновление

```bash
cd obzvon && git pull && docker compose up -d --build
```

Итоги и пользователи не затрагиваются, они в томе.

## Операторы

```bash
docker compose exec obzvon node server.js user add anna 'пароль' 'Анна'
docker compose exec obzvon node server.js user passwd anna 'новый пароль'
docker compose exec obzvon node server.js user del anna
docker compose exec obzvon node server.js user list
```

## Резервная копия

Раз в день копируйте базу из тома:

```bash
docker compose exec obzvon node -e "const {DatabaseSync}=require('node:sqlite');new DatabaseSync('/var/lib/obzvon/obzvon.db').exec(\"VACUUM INTO '/var/lib/obzvon/backup-$(date +%F).db'\")"
docker run --rm -v obzvon_obzvon-data:/v -v "$PWD":/out alpine sh -c 'cp /v/backup-*.db /out/'
```

(имя тома смотрите в `docker volume ls`).

## Перенос итогов из локального запуска

Остановите локальный сервер и положите файл `data/obzvon.db` в том до первого запуска:

```bash
docker compose up --no-start
docker run --rm -v obzvon_obzvon-data:/v -v "$PWD/data":/src alpine cp /src/obzvon.db /v/
docker compose up -d
```

## Данные

Справочники `data/clubs*.json` (контакты компаний из 2ГИС) лежат в репозитории, поэтому репозиторий должен оставаться **закрытым**. Проверьте условия использования источника данных, прежде чем давать доступ людям вне компании.
