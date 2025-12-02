"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MongodbService = void 0;
const common_1 = require("@nestjs/common");
const mongodb_1 = require("mongodb");
const config_1 = require("@nestjs/config");
let MongodbService = class MongodbService {
    configService;
    client;
    db;
    constructor(configService) {
        this.configService = configService;
    }
    async onModuleInit() {
        const uri = this.configService.get('DATABASE_URL');
        if (!uri) {
            throw new Error('DATABASE_URL is not defined in environment variables');
        }
        this.client = new mongodb_1.MongoClient(uri);
        await this.client.connect();
        const dbName = this.configService.get('DATABASE_NAME') || 'commit-push';
        this.db = this.client.db(dbName);
        console.log('✅ Connected to MongoDB');
    }
    async onModuleDestroy() {
        await this.client.close();
        console.log('🔌 Disconnected from MongoDB');
    }
    getDb() {
        return this.db;
    }
    getClient() {
        return this.client;
    }
};
exports.MongodbService = MongodbService;
exports.MongodbService = MongodbService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], MongodbService);
//# sourceMappingURL=mongodb.service.js.map