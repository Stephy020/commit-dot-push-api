import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { MongodbService } from '../database/mongodb.service';
import { ObjectId } from 'mongodb';
import { JwtPayload, AuthResponse, DbUser } from './types/auth.types';

interface GithubUserData {
  githubId: string;
  email: string;
  name: string;
  avatarUrl?: string;
  accessToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private mongodb: MongodbService,
    private jwtService: JwtService,
  ) {}

  async validateGithubUser(data: GithubUserData) {
    const { githubId, email, name, avatarUrl } = data;
    const db = this.mongodb.getDb();
    const usersCollection = db.collection<DbUser>('users');

    let user = await usersCollection.findOne({ githubId });

    if (!user) {
      const newDoc: DbUser = {
        _id: new ObjectId(),
        githubId,
        email,
        name,
        avatarUrl,
        githubAccessToken: data.accessToken,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const result = await usersCollection.insertOne(newDoc);
      user = (await usersCollection.findOne({ _id: result.insertedId }))!;
    } else {
      // Update user info
      await usersCollection.updateOne(
        { _id: user._id },
        {
          $set: {
            name,
            avatarUrl,
            email,
            githubAccessToken: data.accessToken ?? user.githubAccessToken,
            updatedAt: new Date(),
          },
        },
      );
      user = (await usersCollection.findOne({ _id: user._id }))!;
    }

    return user;
  }

  login(user: DbUser): AuthResponse {
    const payload: JwtPayload = {
      sub: user._id.toString(),
      email: user.email,
      githubId: user.githubId,
    };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        avatarUrl: user.avatarUrl,
      },
    };
  }

  async validateUser(userId: string) {
    const db = this.mongodb.getDb();
    const usersCollection = db.collection<DbUser>('users');

    return usersCollection.findOne({ _id: new ObjectId(userId) });
  }

  async listGithubRepos(userId: string) {
    const db = this.mongodb.getDb();
    const usersCollection = db.collection<DbUser>('users');
    const user = await usersCollection.findOne({ _id: new ObjectId(userId) });
    if (!user || !user.githubAccessToken) {
      throw new Error('GitHub token not found for user');
    }

    const res = await fetch('https://api.github.com/user/repos?per_page=50', {
      headers: {
        Authorization: `Bearer ${user.githubAccessToken}`,
        Accept: 'application/vnd.github+json',
      },
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`GitHub API error: ${res.status} ${text}`);
    }
    const repos = (await res.json()) as unknown as Array<{
      id: number;
      name: string;
      full_name: string;
      private: boolean;
      html_url: string;
      default_branch: string;
    }>;
    return repos.map((r) => ({
      id: r.id,
      name: r.name,
      full_name: r.full_name,
      private: r.private,
      html_url: r.html_url,
      default_branch: r.default_branch,
    }));
  }
}
