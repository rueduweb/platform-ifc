import { Module } from '@nestjs/common';
import { ArticlesService } from './articles.service';
import { ArticlesController } from './articles.controller';
import { DatabaseModule } from './../database/database.module';
import { MediaModule } from 'src/media/media.module';

@Module({
  imports: [DatabaseModule, MediaModule],
  controllers: [ArticlesController],
  providers: [ArticlesService],
})
export class ArticlesModule {}
