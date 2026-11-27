import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '@prisma/client';

import { UpdateFeatureTeamDto } from './dto/update-feature-team.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class FeatureTeamsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const teams = await this.prisma.team.findMany({
      orderBy: {
        rank: 'asc',
      },
    });
    console.log('[PRISMA] Première équipe :', teams[0]);

    console.log(
      '[PRISMA] Propriétés retournées :',
      Object.keys(teams[0] ?? {}),
    );

    return teams;
  }

  async update(id: number, dto: UpdateFeatureTeamDto) {
    const hasChanges = Object.values(dto).some((value) => value !== undefined);

    if (!hasChanges) {
      throw new BadRequestException('Au moins un champ doit être fourni.');
    }

    try {
      return await this.prisma.team.update({
        where: { id },
        data: dto,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(
          `Aucune équipe trouvée avec l'identifiant ${id}.`,
        );
      }

      throw error;
    }
  }
}
