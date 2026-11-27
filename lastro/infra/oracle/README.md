# Servidor grátis na Oracle Cloud (Always Free)

Cria uma máquina ARM Ampere A1 (4 núcleos, 24 GB, 100 GB de disco) com Ubuntu 22.04, firewall, fail2ban, Docker e um PostgreSQL pronto para o futuro backend de sincronização do Lastro. O PostgreSQL escuta só em `127.0.0.1`: nada de banco aberto na internet.

> A primeira versão do app é 100% offline e não usa este servidor. Ele fica pronto para quando a sincronização entrar.

**Os arquivos aqui não foram validados com o Terraform** (não há Terraform neste ambiente). Rode `terraform validate` antes do `apply`.

## O jeito mais fácil: Cloud Shell da Oracle (sem chaves de API)

O Cloud Shell é um terminal dentro do site da Oracle. Você já entra autenticado, o Terraform já vem instalado, e **você não precisa gerar nem copiar chave nenhuma**. Prefira um computador: no celular o terminal fica apertado.

1. Entre no console (cloud.oracle.com) e clique no ícone `>_` no topo, à direita (Cloud Shell). Espere abrir.
2. No terminal: `ssh-keygen -t ed25519` (Enter em tudo) e depois `cat ~/.ssh/id_ed25519.pub`. Copie a linha que começa com `ssh-ed25519`.
3. Leve estes arquivos para o Cloud Shell: `git clone https://github.com/Jampierry/system.git` (o repositório é privado, então o Git pede usuário e um token de acesso do GitHub) ou use Menu do Cloud Shell > Upload e envie a pasta `infra/oracle`.
4. `cd system/lastro/infra/oracle` e crie o arquivo de variáveis (só duas linhas, sem chaves):
   ```
   cat > terraform.tfvars <<'EOT'
   ssh_public_key = "COLE-AQUI-A-LINHA-ssh-ed25519"
   EOT
   ```
   A região e a tenancy o Cloud Shell já preenche sozinho (`TF_VAR_region` e `TF_VAR_tenancy_ocid`).
5. `terraform init`, `terraform validate`, `terraform plan` e `./apply-retry.sh`.

Depois me mande só a saída do `terraform plan` (sem OCIDs, se quiser) ou a mensagem de erro, se aparecer.

## Alternativa: terraform no seu computador

Precisa gerar a chave de API (veja a seção abaixo).

## O que só você pode fazer

Eu não tenho acesso à sua conta Oracle e não devo receber suas senhas ou chaves. Tudo abaixo é feito no seu computador.

1. **Criar a conta** em https://www.oracle.com/br/cloud/free/. Ela pede um cartão para confirmar a identidade. O Always Free não cobra, mas a Oracle pode fazer uma autorização pequena e devolvê-la.
2. **Escolher a região de origem com cuidado.** Ela não muda depois, e os recursos Always Free só existem nela. A máquina ARM costuma faltar em algumas regiões; São Paulo (`sa-saopaulo-1`) e Vinhedo (`sa-vinhedo-1`) são as mais próximas.
3. **Gerar a chave de API:** Perfil > Meu perfil > Chaves de API > Adicionar chave. Baixe a chave privada `.pem` e copie o bloco de configuração que a Oracle mostra (tenancy, user, fingerprint, region).
4. **Ter uma chave SSH:** `ssh-keygen -t ed25519`. Só o conteúdo do arquivo `.pub` vai para o Terraform.

## Passos

```
cd lastro/infra/oracle
cp terraform.tfvars.example terraform.tfvars   # preencha com os dados da conta
terraform init
terraform validate
terraform plan
./apply-retry.sh                               # tenta até haver capacidade
```

Ao terminar, o Terraform mostra `public_ip` e o comando `ssh ubuntu@IP`. Espere uns 2 a 3 minutos para o primeiro boot terminar (instala Docker e sobe o banco). Para conferir: `ssh ubuntu@IP "docker ps"`.

## Se der "Out of host capacity"

É falta de máquinas ARM livres, não erro seu. O `apply-retry.sh` já tenta de novo sozinho. Também ajuda trocar `availability_domain_index` (0, 1 ou 2) e tentar de madrugada. Como último recurso, use `ocpus = 2` e `memory_gb = 12`.

## Limites do Always Free (para não ser cobrado)

- No total da conta: 4 OCPUs e 24 GB de A1, e 200 GB de armazenamento em bloco. O Terraform recusa valores acima disso.
- Mantenha a conta no plano gratuito. Se você migrar para "Pay As You Go", as coisas Always Free continuam grátis, mas qualquer recurso fora do limite passa a cobrar.
- A Oracle pode recuperar máquinas Always Free ociosas por muito tempo (uso baixo de CPU, rede e memória por vários dias). Mantenha algum uso ou monitore.

## Segurança

- **SSH:** troque `ssh_allowed_cidr` pelo seu IP (`SEU.IP/32`). Só chave SSH, sem senha.
- Nunca faça commit de `terraform.tfvars`, de `*.pem` ou de `*.tfstate` (o `.gitignore` aqui já ignora). O estado do Terraform pode conter dados sensíveis.
- A senha do banco é gerada na máquina e fica em `/opt/lastro/.env`, legível só pelo root. Ela não passa pelo Terraform nem pelo Git.
- Faça backup do disco do PostgreSQL (`/opt/lastro/pgdata`) antes de guardar dados que importem.
- HTTPS: quando houver um domínio, acrescente um proxy (por exemplo Caddy) no `docker-compose.yml`. As portas 80 e 443 já estão abertas.

## Desfazer

`terraform destroy` apaga a máquina, a rede e o disco (inclusive os dados do banco).
