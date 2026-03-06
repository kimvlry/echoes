import { Controller, Get, Param, Query, Render } from "@nestjs/common";

@Controller()
export class AppController {
  private resolveUser(auth?: string) {
    const normalizedAuth = (auth ?? "").toLowerCase();
    const isAuthenticated = normalizedAuth === "1" || normalizedAuth === "true";

    if (!isAuthenticated) {
      return { isAuthenticated: false };
    }

    return {
      isAuthenticated: true,
      name: "Kim Valerie",
    };
  }

  private getPageModel(
    page: string,
    title: string,
    path: string,
    auth?: string,
    extraScripts: string[] = [],
  ) {
    return {
      title,
      currentPage: page,
      currentPath: path,
      user: this.resolveUser(auth),
      extraScripts,
    };
  }

  private getDemoPosts() {
    return [
      {
        recipient: "***",
        colorClass: "bg-blue",
        text: "спасибо миру за земфиру",
      },
      {
        recipient: "you",
        colorClass: "bg-pink",
        text: "for being around",
      },
      {
        recipient: "K.",
        colorClass: "bg-green",
        text: "Thank you for believing in me every day.",
      },
    ];
  }

  @Get()
  @Render("pages/home")
  getHomePage(@Query("auth") auth?: string) {
    return {
      ...this.getPageModel(
        "home",
        "The Gratitude Archive - A digital collection of unsent messages of thanks and appreciation",
        "/",
        auth,
        ["/scripts/feed_loader.js", "/scripts/search_filter.js"],
      ),
      posts: this.getDemoPosts(),
    };
  }

  @Get("about")
  @Render("pages/about")
  getAboutPage(@Query("auth") auth?: string) {
    return this.getPageModel(
      "about",
      "About - The Gratitude Archive",
      "/about",
      auth,
    );
  }

  @Get("donate")
  @Render("pages/donate")
  getDonatePage(@Query("auth") auth?: string) {
    return this.getPageModel(
      "donate",
      "Donate - The Gratitude Archive",
      "/donate",
      auth,
    );
  }

  @Get("terms")
  @Render("pages/terms")
  getTermsPage(@Query("auth") auth?: string) {
    return this.getPageModel(
      "terms",
      "Terms - The Gratitude Archive",
      "/terms",
      auth,
    );
  }

  @Get("card-constructor")
  @Render("pages/card-constructor")
  getCardConstructorPage(@Query("auth") auth?: string) {
    return this.getPageModel(
      "card-constructor",
      "Create Card - The Gratitude Archive",
      "/card-constructor",
      auth,
      ["/scripts/card_constructor.js"],
    );
  }

  @Get("post/:id")
  @Render("pages/post")
  getPostPage(@Param("id") id: string, @Query("auth") auth?: string) {
    const post = this.getDemoPosts()[0];
    return {
      ...this.getPageModel(
        "post",
        `Post #${id} - The Gratitude Archive`,
        `/post/${id}`,
        auth,
      ),
      post,
    };
  }
}