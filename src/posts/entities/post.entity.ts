export enum PostColor {
  WHITE = "white",
  BLACK = "black",
  CYAN = "cyan",
  BLUE = "blue",
  GREEN = "green",
  YELLOW = "yellow",
  ORANGE = "orange",
  PURPLE = "purple",
  PINK = "pink",
  GRAY = "gray",
}

export class Post {
  id!: string;
  userId!: string;
  color!: PostColor;
  content!: string;
  recipientName!: string;
  createdAt!: Date;
}
