locals {
  tags = {
    "ns:group"   = "porta-gate"
    "ns:service" = "jp-postal-code-api"
    "ns:env"     = "prod"
  }
}

provider "aws" {
  region  = "ap-northeast-1"
  profile = "porta-gate-prod"

  # Refuse to run against any other account by mistake.
  allowed_account_ids = ["509399631692"]

  default_tags {
    tags = local.tags
  }
}

provider "aws" {
  alias   = "us_east_1"
  region  = "us-east-1"
  profile = "porta-gate-prod"

  allowed_account_ids = ["509399631692"]

  default_tags {
    tags = local.tags
  }
}
