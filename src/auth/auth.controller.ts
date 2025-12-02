import { Controller, Get, UseGuards, Req, Res } from '@nestjs/common';
import { AuthService } from './auth.service';
import { GithubAuthGuard, JwtAuthGuard } from './guards/auth.guards';
import type { Response, Request } from 'express';
import { DbUser } from './types/auth.types';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Get('github')
  @UseGuards(GithubAuthGuard)
  async githubAuth() {
    // Guard redirects to GitHub
  }

  @Get('github/callback')
  @UseGuards(GithubAuthGuard)
  githubCallback(@Req() req: Request & { user: DbUser }, @Res() res: Response) {
    const user = req.user as unknown as DbUser;
    const authResponse = this.authService.login(user);

    // Redirect to frontend with token
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    res.redirect(
      `${frontendUrl}/auth/callback?token=${authResponse.access_token}`,
    );
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getProfile(@Req() req: Request & { user: { userId: string } }) {
    const info = req.user;
    return this.authService.validateUser(info.userId);
  }

  @Get('repos')
  @UseGuards(JwtAuthGuard)
  async listRepos(@Req() req: Request & { user: { userId: string } }) {
    const info = req.user;
    return this.authService.listGithubRepos(info.userId);
  }
}
