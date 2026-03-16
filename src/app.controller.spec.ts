import { Test, TestingModule } from "@nestjs/testing";
import { AppController } from "./app.controller";
import type { Request, Response } from "express";

describe("AppController", () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe("MVC pages", () => {
    it("should redirect / to /posts", () => {
      const redirect = jest.fn<void, [number, string]>();
      const res = { redirect } as unknown as Response;

      appController.getHomePage(res);
      expect(redirect).toHaveBeenCalledWith(303, "/posts");
    });

    it("should return unauthenticated session model by default", () => {
      const req = {} as unknown as Request;
      const model = appController.getAboutPage(req);

      expect(model.user.isAuthenticated).toBe(false);
      expect(model.currentPage).toBe("about");
    });
  });
});
