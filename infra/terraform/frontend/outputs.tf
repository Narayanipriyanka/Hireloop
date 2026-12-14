output "frontend_bucket_name" {
  description = "S3 bucket name created for hireloop-frontend"
  value       = aws_s3_bucket.hireloop_frontend.id
}

output "frontend_website_url" {
  description = "S3 static website URL for hireloop-frontend"
  value       = "http://${aws_s3_bucket_website_configuration.hireloop_frontend_website.website_endpoint}"
}

output "api_gateway_url" {
  description = "API Gateway endpoint URL for hireloop-frontend-api"
  value       = aws_apigatewayv2_api.hireloop_api.api_endpoint
}

output "frontend_https_url" {
  description = "HTTPS CloudFront URL for hireloop-frontend"
  value       = "https://${aws_cloudfront_distribution.hireloop_frontend_cdn.domain_name}"
}
