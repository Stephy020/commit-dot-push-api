import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { MongoClient, Db } from 'mongodb';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MongodbService implements OnModuleInit, OnModuleDestroy {
  private client: MongoClient;
  private db: Db;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    const uri = this.configService.get<string>('DATABASE_URL');
    if (!uri) {
      throw new Error('DATABASE_URL is not defined in environment variables');
    }

    this.client = new MongoClient(uri);
    await this.client.connect();

    // Extract database name from URI or use default
    const dbName =
      this.configService.get<string>('DATABASE_NAME') || 'commit-push';
    this.db = this.client.db(dbName);

    console.log('✅ Connected to MongoDB');
  }

  async onModuleDestroy() {
    await this.client.close();
    console.log('🔌 Disconnected from MongoDB');
  }

  getDb(): Db {
    return this.db;
  }

  getClient(): MongoClient {
    return this.client;
  }
}
