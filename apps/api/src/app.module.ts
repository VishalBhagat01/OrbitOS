import { Module } from "@nestjs/common";
import { AppController } from "./app.controller";
import { DatabaseModule } from "./modules/database/database.module";
import { TenantModule } from "./modules/tenant/tenant.module";

@Module({
  imports: [DatabaseModule, TenantModule],
  controllers: [AppController],
})
export class AppModule {}
