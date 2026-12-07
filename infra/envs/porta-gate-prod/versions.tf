terraform {
  # use_lockfile (S3 native state locking) needs Terraform 1.10 or later; the module itself
  # supports 1.6+. The account has no DynamoDB lock table.
  required_version = ">= 1.10"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.75"
    }
  }

  backend "s3" {
    bucket       = "pg-prod-tfstate"
    key          = "jp-postal-code-api/terraform.tfstate"
    region       = "ap-northeast-1"
    profile      = "porta-gate-prod"
    encrypt      = true
    use_lockfile = true
  }
}
