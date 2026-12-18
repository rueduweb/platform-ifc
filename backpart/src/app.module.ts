import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database/database.module';
import { FeatureUserModule } from './feature-user/feature-user.module';
import { ThrottlerModule } from '@nestjs/throttler';
import { FeatureUserController } from './feature-user/feature-user.controller';
import { FeatureUserService } from './feature-user/feature-user.service';
import { AuthModule } from './auth/auth.module';
import { ArticlesModule } from './feature-articles/articles.module';
import { GamesModule } from './feature-games/games.module';
import { PlayersModule } from './feature-players/players.module';
import { PartnersModule } from './feature-partners/partners.module';
import { RegulsModule } from './feature-reguls/reguls.module';
import { PrismaModule } from './prisma/prisma.module';
import { PrismaService } from './prisma/prisma.service';
import { FeatureTeamsModule } from './feature-teams/feature-teams.module';
import { MediaModule } from './media/media.module';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        name: 'short',
        ttl: 1000,
        limit: 3,
      },
      {
        name: 'medium',
        ttl: 10000,
        limit: 20,
      },
      {
        name: 'long',
        ttl: 60000,
        limit: 100,
      },
    ]),
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ScheduleModule.forRoot(),
    DatabaseModule,
    FeatureUserModule,
    AuthModule,
    ArticlesModule,
    GamesModule,
    PlayersModule,
    PartnersModule,
    RegulsModule,
    PrismaModule,
    FeatureTeamsModule,
    MediaModule,
  ],
  controllers: [AppController, FeatureUserController],
  providers: [AppService, FeatureUserService, PrismaService],
})
export class AppModule {}
