import { PartialType } from "@nestjs/mapped-types";
import { CreatePostDto } from "./create-post.dto";
import { IsOptional, IsString, MaxLength } from "class-validator";

export class UpdatePostDto extends PartialType(CreatePostDto) {
  // HTML checkbox may submit "on". We interpret truthy values in controller.
  @IsOptional()
  @IsString()
  @MaxLength(10)
  removeImage?: string;
}
