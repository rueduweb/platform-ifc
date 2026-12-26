import { Service } from '@angular/core';

import { RankedTeam } from '../models/ranked-team.model';
import { Team } from '../models/team.model';

@Service()
export class ChampionshipRanking {

  private readonly VICTORY_POINTS = 4;
  private readonly DRAW_POINTS = 2;
  private readonly LOSS_POINTS = 1;
  private readonly FORFAIT_POINTS = 0;

  calculateRanking(teams: readonly Team[]): RankedTeam[] {

    return teams
      .map(team => ({
        ...team,
        pts: this.calculatePoints(team),
        avg: this.calculateAverage(team),
        nbMatches: this.calculateMatches(team),
      }))
      .sort((teamA, teamB) =>
        this.compareTeams(teamA, teamB)
      )
      .map((team, index) => ({
        ...team,
        rank: index + 1,
      }));
  }

  /**
   * Calcule les points sportifs
   * puis déduit les points de pénalité.
   */
  private calculatePoints(team: Team): number {

    const sportPoints =
      team.nbW * this.VICTORY_POINTS +
      team.nbD * this.DRAW_POINTS +
      team.nbL * this.LOSS_POINTS +
      team.nbForfeit * this.FORFAIT_POINTS;

    return sportPoints - team.penalty;
  }

  private calculateAverage(team: Team): number {
    return team.nbGoal - team.nbConce;
  }

  /**
   * Calcule le nombre de matchs réellement joués.
   * Les forfaits sont exclus du calcul.
   */
  private calculateMatches(team: Team): number {
    return (
      team.nbW +
      team.nbD +
      team.nbL
    );
  }

  private compareTeams(
    teamA: RankedTeam,
    teamB: RankedTeam
  ): number {

    // 1. Points décroissants
    if (teamA.pts !== teamB.pts) {
      return teamB.pts - teamA.pts;
    }

    // 2. Goal-average décroissant
    if (teamA.avg !== teamB.avg) {
      return teamB.avg - teamA.avg;
    }

    // 3. Nombre de buts encaissés croissant
    // Moins de buts encaissés = meilleure position
    if (teamA.nbConce !== teamB.nbConce) {
      return teamA.nbConce - teamB.nbConce;
    }

    // 4. Nombre de buts marqués décroissant
    if (teamA.nbGoal !== teamB.nbGoal) {
      return teamB.nbGoal - teamA.nbGoal;
    }

    // 5. Critère stable
    return teamA.id - teamB.id;
  }
}
