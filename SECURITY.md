# Security Policy

## Reporting

Report suspected vulnerabilities privately to security@makepay.io.

## Security Notes

- Never place MakePay API keys in Squarespace Code Injection or Embed blocks.
- Keep product pricing in the relay catalog.
- Validate MakePay webhooks with `X-MakePay-Signature`.
- Treat browser-submitted product IDs as selectors, not price authority.

