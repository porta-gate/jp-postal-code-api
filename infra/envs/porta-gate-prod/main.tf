data "aws_route53_zone" "porta_gate" {
  name         = "porta-gate.jp."
  private_zone = false
}

module "postal_code_api" {
  source = "../../modules/postal-code-api"

  providers = {
    aws           = aws
    aws.us_east_1 = aws.us_east_1
  }

  name           = "jp-postal-code-api"
  bucket_name    = "pg-prod-jp-postal-code-api"
  domain_name    = "postal-code-api.porta-gate.jp"
  hosted_zone_id = data.aws_route53_zone.porta_gate.zone_id

  github_oidc_provider_arn = "arn:aws:iam::509399631692:oidc-provider/token.actions.githubusercontent.com"
  github_oidc_subjects     = ["repo:porta-gate@196411057/jp-postal-code-api@1486683100:ref:refs/heads/main"]
}
