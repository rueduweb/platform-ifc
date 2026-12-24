import { Test, TestingModule } from '@nestjs/testing';
import { ArticlesMediaController } from './articles-media.controller';

describe('ArticlesMediaController', () => {
  let controller: ArticlesMediaController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ArticlesMediaController],
    }).compile();

    controller = module.get<ArticlesMediaController>(ArticlesMediaController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
