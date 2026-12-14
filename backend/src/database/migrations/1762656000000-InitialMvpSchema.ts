import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialMvpSchema1762656000000 implements MigrationInterface {
  name = 'InitialMvpSchema1762656000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
    await queryRunner.query(
      `CREATE TYPE "users_role_enum" AS ENUM('customer', 'admin', 'seller')`,
    );
    await queryRunner.query(
      `CREATE TYPE "orders_status_enum" AS ENUM('PENDING', 'PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED')`,
    );

    await queryRunner.query(`
      CREATE TABLE "profile" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying NOT NULL,
        "cpf" character varying,
        "birthDate" date,
        "phone" character varying,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "createdBy" character varying NOT NULL,
        "updatedBy" character varying,
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "userId" uuid,
        "emergencyContactName" character varying,
        "emergencyContactPhone" character varying,
        "emergencyContactRelationship" character varying,
        "addressStreet" character varying,
        "addressNumber" character varying,
        "addressDistrict" character varying,
        "addressCity" character varying,
        "addressState" character varying,
        "addressZipcode" character varying,
        "addressCep" character varying,
        CONSTRAINT "PK_3dd8bfc97e4a77c70971591bdcb" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_076db4b6e428a66ccb957c566b7" UNIQUE ("cpf"),
        CONSTRAINT "REL_a24972ebd73b106250713dcddd" UNIQUE ("userId")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying NOT NULL,
        "email" character varying NOT NULL,
        "avatarKey" character varying(255),
        "password" character varying NOT NULL,
        "role" "users_role_enum" NOT NULL DEFAULT 'customer',
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "createdBy" character varying,
        "updatedBy" character varying,
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "profileId" uuid,
        CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"),
        CONSTRAINT "REL_b1bda35cdb9a2c1b777f5541d8" UNIQUE ("profileId")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "product" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying NOT NULL,
        "quantity" integer NOT NULL,
        "brand" character varying NOT NULL,
        "description" text,
        "price" numeric(10,2) NOT NULL,
        "images" jsonb,
        "isActive" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "createdby" uuid,
        "updatedby" uuid,
        CONSTRAINT "CHK_product_quantity_non_negative" CHECK ("quantity" >= 0),
        CONSTRAINT "PK_bebc9158e480b949565b4dc7a82" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "promotion" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "title" character varying NOT NULL,
        "discountPercentage" numeric NOT NULL,
        "startDate" TIMESTAMP NOT NULL,
        "endDate" TIMESTAMP NOT NULL,
        "isActive" boolean NOT NULL DEFAULT true,
        "productId" uuid,
        "createdById" uuid,
        CONSTRAINT "PK_fab3630e0789a2002f1cadb7d38" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "cart" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid,
        CONSTRAINT "PK_c524ec48751b9b5bcfbf6e59be7" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "cart_item" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "quantity" integer NOT NULL,
        "cartId" uuid,
        "productId" uuid,
        CONSTRAINT "PK_bd94725aa84f8cf37632bcde997" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "orders" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "idempotencyKey" character varying(128),
        "status" "orders_status_enum" NOT NULL DEFAULT 'PENDING',
        "total" numeric,
        "shippingAddress" jsonb,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_710e2d4957aa5878dfe94e4ac2f" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_orders_user_idempotency_key" ON "orders" ("userId", "idempotencyKey") WHERE "idempotencyKey" IS NOT NULL`,
    );

    await queryRunner.query(`
      CREATE TABLE "order_items" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "orderId" uuid NOT NULL,
        "productId" uuid NOT NULL,
        "priceAtPurchase" numeric(10,2) NOT NULL,
        "productName" character varying NOT NULL,
        "quantity" integer NOT NULL,
        "subtotal" numeric(10,2) NOT NULL,
        CONSTRAINT "PK_005269d8574e6fac0493715c308" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "payment_attempts" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "orderId" uuid NOT NULL,
        "provider" character varying(32) NOT NULL DEFAULT 'mercado_pago',
        "generation" integer NOT NULL DEFAULT 0,
        "externalReference" character varying(128),
        "expiresAt" TIMESTAMP WITH TIME ZONE,
        "preferenceId" character varying(128),
        "checkoutUrl" text,
        "providerPaymentId" character varying(128),
        "status" character varying(32) NOT NULL DEFAULT 'pending',
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_payment_attempts_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_payment_attempts_order_id"
          FOREIGN KEY ("orderId") REFERENCES "orders"("id")
          ON DELETE NO ACTION ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_payment_attempts_order_id" ON "payment_attempts" ("orderId")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_payment_attempts_provider_preference" ON "payment_attempts" ("provider", "preferenceId") WHERE "preferenceId" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_payment_attempts_provider_payment" ON "payment_attempts" ("provider", "providerPaymentId") WHERE "providerPaymentId" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_payment_attempts_order_generation" ON "payment_attempts" ("orderId", "provider", "generation")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_payment_attempts_external_reference" ON "payment_attempts" ("externalReference") WHERE "externalReference" IS NOT NULL`,
    );

    await queryRunner.query(`
      ALTER TABLE "profile"
      ADD CONSTRAINT "FK_a24972ebd73b106250713dcddd9"
      FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE
    `);
    await queryRunner.query(`
      ALTER TABLE "users"
      ADD CONSTRAINT "FK_b1bda35cdb9a2c1b777f5541d87"
      FOREIGN KEY ("profileId") REFERENCES "profile"("id") ON DELETE CASCADE
    `);
    await queryRunner.query(`
      ALTER TABLE "product"
      ADD CONSTRAINT "FK_bc3272b8fae36d761d2fad4bad5"
      FOREIGN KEY ("createdby") REFERENCES "users"("id") ON DELETE CASCADE
    `);
    await queryRunner.query(`
      ALTER TABLE "product"
      ADD CONSTRAINT "FK_3dc7420f118bbe8ee21de54f6c4"
      FOREIGN KEY ("updatedby") REFERENCES "users"("id") ON DELETE CASCADE
    `);
    await queryRunner.query(`
      ALTER TABLE "promotion"
      ADD CONSTRAINT "FK_9f2d4ec8a543fafdf3cf0cb2c35"
      FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE CASCADE
    `);
    await queryRunner.query(`
      ALTER TABLE "promotion"
      ADD CONSTRAINT "FK_3dcbedbcb347c563e35dc85fa51"
      FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "cart"
      ADD CONSTRAINT "FK_756f53ab9466eb52a52619ee019"
      FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE
    `);
    await queryRunner.query(`
      ALTER TABLE "cart_item"
      ADD CONSTRAINT "FK_29e590514f9941296f3a2440d39"
      FOREIGN KEY ("cartId") REFERENCES "cart"("id") ON DELETE CASCADE
    `);
    await queryRunner.query(`
      ALTER TABLE "cart_item"
      ADD CONSTRAINT "FK_75db0de134fe0f9fe9e4591b7bf"
      FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "orders"
      ADD CONSTRAINT "FK_151b79a83ba240b0cb31b2302d1"
      FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "order_items"
      ADD CONSTRAINT "FK_f1d359a55923bb45b057fbdab0d"
      FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "order_items"
      ADD CONSTRAINT "FK_cdb99c05982d5191ac8465ac010"
      FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE NO ACTION
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "payment_attempts"`);
    await queryRunner.query(`
      ALTER TABLE "users"
      DROP CONSTRAINT "FK_b1bda35cdb9a2c1b777f5541d87"
    `);
    await queryRunner.query(`
      ALTER TABLE "profile"
      DROP CONSTRAINT "FK_a24972ebd73b106250713dcddd9"
    `);
    await queryRunner.query(`DROP TABLE "order_items"`);
    await queryRunner.query(`DROP TABLE "orders"`);
    await queryRunner.query(`DROP TABLE "cart_item"`);
    await queryRunner.query(`DROP TABLE "cart"`);
    await queryRunner.query(`DROP TABLE "promotion"`);
    await queryRunner.query(`DROP TABLE "product"`);
    await queryRunner.query(`DROP TABLE "profile"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TYPE "orders_status_enum"`);
    await queryRunner.query(`DROP TYPE "users_role_enum"`);
  }
}
