import { PostColor } from "../../domain/enums";

export class PostEntity {
  id!: string;
  userId!: string;
  color!: PostColor;
  content!: string;
  recipientName!: string;
  createdAt!: Date;
}
