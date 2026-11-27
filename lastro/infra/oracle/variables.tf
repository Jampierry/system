variable "tenancy_ocid" {
  description = "OCID da tenancy (Perfil > Tenancy no console da Oracle)."
  type        = string
}

variable "user_ocid" {
  description = "OCID do seu usuário. Vazio no Cloud Shell (já autenticado)."
  type        = string
  default     = ""
}

variable "fingerprint" {
  description = "Fingerprint da chave de API. Vazio no Cloud Shell."
  type        = string
  default     = ""
}

variable "private_key_path" {
  description = "Caminho da chave privada de API (.pem) no SEU computador. Vazio no Cloud Shell. Nunca vai para o Git."
  type        = string
  default     = ""
}

variable "region" {
  description = "Região de origem da conta, por exemplo sa-saopaulo-1 ou sa-vinhedo-1. Itens Always Free só existem nela."
  type        = string
}

variable "compartment_ocid" {
  description = "Compartimento onde criar tudo. Vazio usa a raiz (a própria tenancy)."
  type        = string
  default     = ""
}

variable "ssh_public_key" {
  description = "Conteúdo da sua chave SSH pública (ssh-ed25519 ...). Só a pública."
  type        = string
}

variable "ssh_allowed_cidr" {
  description = "Quem pode abrir SSH. Troque 0.0.0.0/0 pelo seu IP, por exemplo 200.100.50.25/32."
  type        = string
  default     = "0.0.0.0/0"
}

variable "availability_domain_index" {
  description = "Qual domínio de disponibilidade tentar (0, 1 ou 2). Mude se faltar capacidade."
  type        = number
  default     = 0
}

variable "ocpus" {
  description = "Núcleos ARM. O limite Always Free é 4 no total da conta."
  type        = number
  default     = 4
  validation {
    condition     = var.ocpus >= 1 && var.ocpus <= 4
    error_message = "Always Free permite no máximo 4 OCPUs de A1 na conta."
  }
}

variable "memory_gb" {
  description = "Memória em GB. O limite Always Free é 24 no total da conta."
  type        = number
  default     = 24
  validation {
    condition     = var.memory_gb >= 1 && var.memory_gb <= 24
    error_message = "Always Free permite no máximo 24 GB de memória de A1 na conta."
  }
}

variable "boot_volume_gb" {
  description = "Disco de boot. O Always Free soma 200 GB de armazenamento em bloco; o mínimo é 50."
  type        = number
  default     = 100
  validation {
    condition     = var.boot_volume_gb >= 50 && var.boot_volume_gb <= 200
    error_message = "Use entre 50 e 200 GB para ficar dentro do Always Free."
  }
}
