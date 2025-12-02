import { OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { MongoClient, Db } from 'mongodb';
import { ConfigService } from '@nestjs/config';
export declare class MongodbService implements OnModuleInit, OnModuleDestroy {
    private configService;
    private client;
    private db;
    constructor(configService: ConfigService);
    onModuleInit(): Promise<void>;
    onModuleDestroy(): Promise<void>;
    getDb(): Db;
    getClient(): MongoClient;
}
