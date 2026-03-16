import { ArgsType, Field, Int } from "@nestjs/graphql";
import { Type } from "class-transformer";
import { IsInt, Max, Min } from "class-validator";

@ArgsType()
export class PageArgs {
  @Field(() => Int, { description: "Page (1-based)", defaultValue: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @Field(() => Int, { description: "Items per page", defaultValue: 20 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize: number = 20;
}
