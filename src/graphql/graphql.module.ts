import { Module } from "@nestjs/common";
import { GraphQLModule } from "@nestjs/graphql";
import { ApolloDriver, ApolloDriverConfig } from "@nestjs/apollo";
import { join } from "path";
import depthLimit from "graphql-depth-limit";
import {
  createComplexityRule,
  fieldExtensionsEstimator,
  simpleEstimator,
} from "graphql-query-complexity";
import type { Request, Response } from "express";
import type { ValidationRule } from "graphql";

export type GqlContext = {
  req: Request;
  res: Response;
};

const depthLimitRule = (
  depthLimit as unknown as (maxDepth: number) => ValidationRule
)(8);
const complexityRule = (
  createComplexityRule as unknown as (options: unknown) => ValidationRule
)({
  maximumComplexity: 80,
  estimators: [
    fieldExtensionsEstimator(),
    simpleEstimator({ defaultComplexity: 1 }),
  ],
});

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      path: "/graphql",
      autoSchemaFile: join(process.cwd(), "src/schema.gql"),
      sortSchema: true,
      context: ({ req, res }: GqlContext) => ({ req, res }),
      validationRules: [depthLimitRule, complexityRule],
    }),
  ],
})
export class AppGraphqlModule {}
