# terraform plan (porta-gate-prod)

Run on 2026-12-07 with Terraform 1.16.0 and hashicorp/aws 6.75.0, profile `porta-gate-prod`
(account 509399631692), against an empty state (`s3://pg-prod-tfstate/jp-postal-code-api/terraform.tfstate`).

```
Plan: 17 to add, 0 to change, 0 to destroy.
```

| Resource                                                                     | Notes                                                                                                                                    |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `aws_s3_bucket.this`                                                         | `pg-prod-jp-postal-code-api` (ap-northeast-1), versioning not configured                                                                 |
| `aws_s3_bucket_ownership_controls.this`                                      | BucketOwnerEnforced                                                                                                                      |
| `aws_s3_bucket_public_access_block.this`                                     | all four blocks on                                                                                                                       |
| `aws_s3_bucket_server_side_encryption_configuration.this`                    | SSE-S3 (AES256)                                                                                                                          |
| `aws_s3_bucket_policy.this`                                                  | `s3:GetObject` for this distribution only (OAC), deny non-TLS                                                                            |
| `aws_s3_object.not_found`                                                    | `errors/404.json`, body of the 404 response                                                                                              |
| `aws_cloudfront_origin_access_control.this`                                  | `jp-postal-code-api`, sigv4 always                                                                                                       |
| `aws_cloudfront_cache_policy.this`                                           | `jp-postal-code-api-static-json`, TTL 0 / 86400 / 31536000, gzip + brotli, no headers/cookies/query                                      |
| `aws_cloudfront_response_headers_policy.this`                                | `jp-postal-code-api-cors`, `Access-Control-Allow-Origin: *`, GET/HEAD, nosniff, HSTS                                                     |
| `aws_cloudfront_distribution.this`                                           | alias `postal-code-api.porta-gate.jp`, PriceClass_200, HTTP/2+3, IPv6, TLSv1.2_2021, 403/404 -> 404 `/errors/404.json` (cached 300 s)    |
| `aws_acm_certificate.this[0]`                                                | us-east-1, `postal-code-api.porta-gate.jp`, DNS validation                                                                               |
| `aws_route53_record.certificate_validation["postal-code-api.porta-gate.jp"]` | in zone `porta-gate.jp.` (Z036124338X14IG6KNXHC)                                                                                         |
| `aws_acm_certificate_validation.this[0]`                                     | waits for the certificate to be issued                                                                                                   |
| `aws_route53_record.alias["A"]`, `aws_route53_record.alias["AAAA"]`          | `postal-code-api.porta-gate.jp` -> CloudFront                                                                                            |
| `aws_iam_role.github_actions[0]`                                             | `jp-postal-code-api-github-actions`, trusted for `repo:porta-gate/jp-postal-code-api:ref:refs/heads/main` via the existing OIDC provider |
| `aws_iam_role_policy.github_actions[0]`                                      | `s3:ListBucket` on the bucket, `s3:PutObject`/`s3:DeleteObject` on `api/*`, `cloudfront:CreateInvalidation` on the distribution          |

Two data sources (`aws_iam_policy_document.bucket`, `aws_iam_policy_document.github_actions[0]`)
are read during apply because they reference ARNs that do not exist yet.

Outputs after apply:

```
api_base_url             = "https://postal-code-api.porta-gate.jp/api/v1/"
bucket_name              = "pg-prod-jp-postal-code-api"
distribution_domain_name = (known after apply)
distribution_id          = (known after apply)
github_actions_role_arn  = (known after apply)
```
