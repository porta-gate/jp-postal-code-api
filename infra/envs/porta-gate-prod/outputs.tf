output "api_base_url" {
  value = module.postal_code_api.api_base_url
}

output "bucket_name" {
  description = "Repository variable POSTAL_CODE_API_BUCKET"
  value       = module.postal_code_api.bucket_name
}

output "distribution_id" {
  description = "Repository variable POSTAL_CODE_API_DISTRIBUTION_ID"
  value       = module.postal_code_api.distribution_id
}

output "distribution_domain_name" {
  value = module.postal_code_api.distribution_domain_name
}

output "github_actions_role_arn" {
  description = "Repository variable POSTAL_CODE_API_ROLE_ARN"
  value       = module.postal_code_api.github_actions_role_arn
}
