import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { db, pool, withTenantContext, DbTransaction } from "@orbit/database";

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  public readonly db = db;
  public readonly pool = pool;

  async withTenantContext<T>(
    tenantId: string,
    callback: (tx: DbTransaction) => Promise<T>
  ): Promise<T> {
    return withTenantContext(tenantId, callback);
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }
}

