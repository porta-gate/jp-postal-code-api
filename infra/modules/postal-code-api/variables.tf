variable "name" {
  description = "Name used for CloudFront policies, the origin access control and the IAM role. Must be unique in the account."
  type        = string
  default     = "jp-postal-code-api"
}

variable "bucket_name" {
  description = "Name of the private S3 bucket that stores the JSON files (globally unique)."
  type        = string
}

variable "force_destroy" {
  description = "Allow `terraform destroy` to delete the bucket while it still holds the ~150,000 JSON files."
  type        = bool
  default     = false
}

variable "domain_name" {
  description = "Custom domain for the API, e.g. postal-code-api.example.jp. Leave null to use the CloudFront domain only."
  type        = string
  default     = null
}

variable "hosted_zone_id" {
  description = "Route 53 public hosted zone that contains domain_name. Required when domain_name is set."
  type        = string
  default     = null
}

variable "price_class" {
  description = "CloudFront price class. PriceClass_200 is the cheapest class that includes edge locations in Japan."
  type        = string
  default     = "PriceClass_200"
}

variable "default_ttl" {
  description = "CloudFront TTL (seconds) for objects without Cache-Control. The update workflow sets max-age itself and invalidates /api/* after each upload."
  type        = number
  default     = 86400
}

variable "max_ttl" {
  description = "Upper bound (seconds) for how long CloudFront honors the origin's Cache-Control."
  type        = number
  default     = 31536000
}

variable "error_caching_min_ttl" {
  description = "How long (seconds) CloudFront caches the 404 response for an unknown postal code."
  type        = number
  default     = 300
}

variable "not_found_body" {
  description = "JSON body returned with 404 for unknown postal codes and other missing paths."
  type        = string
  default     = "{\"error\":\"Not Found\"}\n"
}

variable "create_github_actions_role" {
  description = "Create the IAM role that the update workflow assumes through GitHub's OIDC provider."
  type        = bool
  default     = true
}

variable "github_oidc_provider_arn" {
  description = "ARN of the existing IAM OIDC provider for token.actions.githubusercontent.com (this module does not create it)."
  type        = string
  default     = null
}

variable "github_oidc_subjects" {
  description = "OIDC `sub` claims allowed to assume the role, e.g. repo:OWNER@OWNER_ID/REPO@REPO_ID:ref:refs/heads/main (check with gh api repos/OWNER/REPO/actions/oidc/customization/sub)."
  type        = list(string)
  default     = ["repo:porta-gate/jp-postal-code-api:ref:refs/heads/main"]
}

variable "tags" {
  description = "Tags added to taggable resources (in addition to the provider's default_tags)."
  type        = map(string)
  default     = {}
}
