# Вход в Dear Friends по почте

Список участников и отправка писем настраиваются отдельно. Запись в members открывает доступ после подтверждения почты. Для доставки участникам вне команды проекта нужен [собственный SMTP в Supabase](https://supabase.com/docs/guides/auth/auth-smtp).

## Предлагаемая настройка Yandex Cloud Postbox

1. В [Yandex Cloud Postbox](https://yandex.cloud/ru/docs/postbox/quickstart) проверь тариф и условия биллинга. После подключения [создай адрес](https://yandex.cloud/ru/docs/postbox/operations/create-address) для поддомена mail.dearfriends.ru и выбери простую настройку DKIM.
2. У DNS-провайдера добавь только записи для почтового поддомена, которые выдаст Postbox. Дождись подтверждения адреса. Существующие настройки сайта и входящей почты сохраняются.
3. Для отправки создай отдельный сервисный аккаунт с ролью `postbox.sender` и API-ключом с областью `yc.postbox.send`. [Параметры SMTP и создание ключа](https://yandex.cloud/ru/docs/postbox/operations/send-email).
4. В проекте Supabase открой Authentication → Emails → SMTP Settings. Включи собственный SMTP и заполни поля из таблицы.

| Поле | Значение |
|---|---|
| Sender email | login@mail.dearfriends.ru |
| Sender name | Dear Friends |
| Host | postbox.cloud.yandex.net |
| Port | 587 (STARTTLS) |
| Username | Идентификатор API-ключа |
| Password | Секретная часть API-ключа |

Секрет вводится только в настройках Supabase. Не помещай его в HTML, репозиторий, переписку или скриншоты.

5. В Authentication → URL Configuration проверь Site URL и разрешённый адрес перехода `https://dearfriends.ru/`. Проверь [лимиты отправки](https://supabase.com/docs/guides/auth/rate-limits).
6. Запроси по одной ссылке на сайте для каждого участника. Открой каждую ссылку в отдельном браузере или на отдельном устройстве. После входа проверь домофон и обмен сообщениями в обе стороны.

Ошибка 429 означает ограничение частоты. Многократные нажатия не ускоряют отправку. Для проверки конкретной причины смотри Auth Logs проекта.
