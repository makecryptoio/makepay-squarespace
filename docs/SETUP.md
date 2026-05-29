# Setup

## 1. Deploy Relay

```bash
npm start
```

Configure:

```bash
MAKEPAY_KEY_ID=...
MAKEPAY_KEY_SECRET=...
MAKEPAY_WEBHOOK_SECRET=...
MAKEPAY_PRODUCTS_JSON='{"consultation":{"title":"Consultation","amount":"49.00","currency":"USD"}}'
```

## 2. Add Squarespace Snippet

In a Code Block or Code Injection area:

```html
<button data-makepay-product="consultation">Pay with MakePay</button>
<script src="https://payments.example.com/embed.js"
        data-makepay-relay="https://payments.example.com"
        defer></script>
```

## 3. Configure Webhook

Point MakePay webhooks at:

```text
https://payments.example.com/makepay/webhooks
```

The relay verifies `X-MakePay-Signature`.

