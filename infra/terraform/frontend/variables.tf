variable "aws_region" {
  description = "AWS region to deploy hireloop frontend"
  type        = string
  default     = "ap-south-1"
}

variable "frontend_bucket_name" {
  description = "Optional S3 bucket name; if empty, Terraform creates hireloop-frontend-<random>"
  type        = string
  default     = ""
}

variable "backend_api_url" {
  description = "Base URL of the hireloop-backend EC2 API (e.g. http://<EC2_IP>:8000)"
  type        = string
}
