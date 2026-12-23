# PC AI Hub (Web)

Interface web estática para acessar suas IAs locais de texto (`llama-server`) e imagem (`sd-server`) em qualquer navegador, com login por e-mail via Supabase e túneis HTTPS via Cloudflare Tunnel.

## Segurança
- Nenhum token do PC, endereço privado ou chave `service_role` fica neste repositório.
- O Supabase armazena apenas o login e a tabela `public.hub_config` protegida por RLS (além da lista opcional `public.pc_access`).
- Conversas, prompts e imagens geradas permanecem exclusivamente no seu PC.
- **Nota honesta sobre TLS:** o Cloudflare Tunnel criptografa o tráfego contra provedor/Wi-Fi e funciona sem VPN, mas a Cloudflare termina o TLS na borda dela. Para privacidade P2P direta sem intermediário, use a rota **Tailscale**.
