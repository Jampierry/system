terraform {
  required_version = ">= 1.5"
  required_providers {
    oci = {
      source  = "oracle/oci"
      version = "~> 6.0"
    }
  }
}

# No Cloud Shell da Oracle você já está autenticado: deixe user_ocid, fingerprint e
# private_key_path vazios. No seu computador, preencha os quatro com a chave de API.
provider "oci" {
  region           = var.region
  tenancy_ocid     = var.user_ocid == "" ? null : var.tenancy_ocid
  user_ocid        = var.user_ocid == "" ? null : var.user_ocid
  fingerprint      = var.user_ocid == "" ? null : var.fingerprint
  private_key_path = var.user_ocid == "" ? null : var.private_key_path
}
