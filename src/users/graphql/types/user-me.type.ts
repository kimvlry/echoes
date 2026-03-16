import { Field, ID, ObjectType } from "@nestjs/graphql";
import { GraphQLISODateTime } from "@nestjs/graphql";

@ObjectType({ description: "Current user profile (private fields allowed)" })
export class UserMe {
  @Field(() => ID, { description: "User id (UUID)" })
  id!: string;

  @Field({ description: "Email" })
  email!: string;

  @Field(() => String, { description: "Username", nullable: true })
  username!: string | null;

  @Field({ description: "Role (USER/ADMIN)" })
  role!: string;

  @Field(() => GraphQLISODateTime, { description: "Registration date/time" })
  createdAt!: Date;

  @Field({ description: "Total posts count" })
  totalPosts!: number;
}
