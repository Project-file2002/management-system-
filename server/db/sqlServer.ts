/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import sql from 'mssql/msnodesqlv8';

const server = process.env.MSSQL_SERVER || 'localhost';
const database = process.env.MSSQL_DATABASE || 'tems';

const trustServerCertificate =
  (process.env.MSSQL_TRUST_SERVER_CERTIFICATE || 'true').toLowerCase() === 'true';

let poolPromise: Promise<sql.ConnectionPool> | null = null;

export function getSqlPool(): Promise<sql.ConnectionPool> {
  if (!poolPromise) {
    poolPromise = sql.connect({
      server,
      database,
      options: {
        trustedConnection: true,
        trustServerCertificate,
      },
    });
  }
  return poolPromise;
}

export { sql };

