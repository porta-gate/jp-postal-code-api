output "bucket_name" {
  description = "S3 bucket to sync dist/api/ into (repository variable POSTAL_CODE_API_BUCKET)."
  value       = aws_s3_bucket.this.bucket
}

output "distribution_id" {
  description = "CloudFront distribution ID (repository variable POSTAL_CODE_API_DISTRIBUTION_ID)."
  value       = aws_cloudfront_distribution.this.id
}

output "distribution_domain_name" {
  description = "CloudFront domain name (*.cloudfront.net)."
  value       = aws_cloudfront_distribution.this.domain_name
}

output "api_base_url" {
  description = "Base URL of the API; append {postalCode}.json."
  value       = "https://${coalesce(var.domain_name, aws_cloudfront_distribution.this.domain_name)}/api/v1/"
}

output "github_actions_role_arn" {
  description = "IAM role for the update workflow (repository variable POSTAL_CODE_API_ROLE_ARN)."
  value       = try(aws_iam_role.github_actions[0].arn, null)
}
