import {Client,Events,GatewayIntentBits,MessageFlags,SlashCommandBuilder} from 'discord.js'
import {research} from './research.mjs'
import {autoUpdate} from './updates.mjs'
const {DISCORD_TOKEN,GUILD_ID}=process.env
if(!DISCORD_TOKEN||!/^\d{17,20}$/.test(GUILD_ID))throw Error('Set DISCORD_TOKEN and GUILD_ID in the environment.')
const {ask}=autoUpdate()
const library=process.env.MSFWAR_RESEARCH==='off'||process.env.KB_PIN!==undefined?null:research()
const client=new Client({intents:[GatewayIntentBits.Guilds],allowedMentions:{parse:[]}})
const command=new SlashCommandBuilder().setName('msf').setDescription('Look up an MSFWAR defense or event')
 .addStringOption(o=>o.setName('mode').setDescription('Category').setRequired(true)
 .addChoices(...['war','crucible','arena','guides','research'].map(value=>({name:value,value}))))
 .addStringOption(o=>o.setName('name').setDescription('Defense, guide title or research topic such as war').setMaxLength(140).setRequired(true))
client.once(Events.ClientReady,async c=>{
 try{
  await c.application.commands.create(command.toJSON(),GUILD_ID)
  console.log('Ready. Try /msf mode:war name:Annihilators')
 }catch{console.error('Could not register /msf. Check installation and server ID.');client.destroy();process.exitCode=1}
})
client.on(Events.InteractionCreate,async i=>{
 if(!i.isChatInputCommand()||i.commandName!=='msf'||i.guildId!==GUILD_ID)return
 const mode=i.options.getString('mode',true),name=i.options.getString('name',true)
 const text=mode==='research'?(library?.ask(name)??'Background research is disabled.'):ask(mode,name)
 const content=text.length>1900?text.slice(0,1900).split('\n').slice(0,-1).join('\n')+'\nMore options at the source above.':text
 try{await i.reply({content,flags:MessageFlags.Ephemeral|MessageFlags.SuppressEmbeds,allowedMentions:{parse:[]}})}
 catch{console.warn('Unable to reply to this interaction.')}
})
await client.login(DISCORD_TOKEN)
