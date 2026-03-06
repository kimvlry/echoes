import { Test, TestingModule } from "@nestjs/testing";
import { AppController } from "./app.controller";

describe("AppController", () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe("MVC pages", () => {
    it("should return authenticated session model when auth=true", () => {
      const model = appController.getHomePage("true");

      expect(model.user.isAuthenticated).toBe(true);
      expect(model.currentPage).toBe("home");
      expect(model.posts.length).toBeGreaterThan(0);
    });

    it("should return unauthenticated session model by default", () => {
      const model = appController.getAboutPage();

      expect(model.user.isAuthenticated).toBe(false);
      expect(model.currentPage).toBe("about");
    });
  });
});
