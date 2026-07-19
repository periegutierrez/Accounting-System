import { query } from '../config/database.js';
import { validationResult } from 'express-validator';

export const listTransactions = async (req,res,next) => {
  try {
    const { partyType, transactionType, page=1, limit=25 } = req.query;
    let sql=`SELECT sj.*,u.name AS preparer_username FROM special_journal_transactions sj
      JOIN users u ON u.id=sj.created_by WHERE sj.company_id=$1`;
    const params=[req.user.companyId];
    if(partyType){params.push(partyType);sql+=` AND sj.party_type=$${params.length}`;}
    if(transactionType){params.push(transactionType);sql+=` AND sj.transaction_type=$${params.length}`;}
    params.push(limit,(page-1)*limit);sql+=` ORDER BY sj.transaction_date DESC,sj.id DESC LIMIT $${params.length-1} OFFSET $${params.length}`;
    const result=await query(sql,params);
    res.json({data:result.rows,pagination:{page:Number(page),limit:Number(limit)}});
  } catch(error){next(error);}
};

export const createTransaction = async (req,res,next) => {
  try {
    const errors=validationResult(req);if(!errors.isEmpty())return res.status(422).json({errors:errors.array()});
    const {partyType,transactionType,transactionDate,clientId,referenceNumber,currency,forexRateId,amount,description}=req.body;
    const company=await query(`SELECT id FROM companies WHERE id=$1 AND $2 IN(local_currency,report_currency)`,[req.user.companyId,currency]);
    if(!company.rows.length)return res.status(422).json({error:'Currency must be the company local or report currency'});
    const client=await query(`SELECT id,client_code,client_name FROM clients WHERE id=$1 AND company_id=$2 AND active=TRUE AND (($3='CUSTOMER' AND is_customer=TRUE) OR ($3='VENDOR' AND is_vendor=TRUE))`,[clientId,req.user.companyId,partyType]);
    if(!client.rows.length)return res.status(422).json({error:`Selected client is not an active ${partyType.toLowerCase()}`});
    let forex={id:null,rate:1};if(forexRateId){const fx=await query(`SELECT id,rate FROM forex_rates WHERE id=$1 AND company_id=$2 AND active=TRUE AND effective_date<=$3`,[forexRateId,req.user.companyId,transactionDate]);if(!fx.rows.length)return res.status(422).json({error:'Forex rate is not active or effective for the transaction date'});forex=fx.rows[0]}
    const partyCode=client.rows[0].client_code,partyName=client.rows[0].client_name;
    const result=await query(`INSERT INTO special_journal_transactions
      (company_id,party_type,transaction_type,transaction_date,client_id,party_code,party_name,reference_number,currency,forex_rate_id,forex_rate,amount,description,created_by)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`,
      [req.user.companyId,partyType,transactionType,transactionDate,clientId,partyCode,partyName,referenceNumber,currency,forex.id,forex.rate,amount,description||null,req.user.userId]);
    res.status(201).json({message:'Special journal transaction recorded',data:result.rows[0]});
  } catch(error){if(error.code==='23505')return res.status(409).json({error:'Reference number already exists for this party type'});next(error);}
};

export const deleteTransaction = async (req,res,next) => {
  try {const result=await query(`DELETE FROM special_journal_transactions WHERE id=$1 AND company_id=$2 AND status='recorded' RETURNING id`,[req.params.id,req.user.companyId]);
    if(!result.rows.length)return res.status(404).json({error:'Special journal transaction not found'});res.json({message:'Transaction deleted'});
  } catch(error){next(error);}
};
