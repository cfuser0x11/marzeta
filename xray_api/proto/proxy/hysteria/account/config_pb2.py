# -*- coding: utf-8 -*-
"""Generated protocol buffer code for Hysteria Account."""
from google.protobuf import descriptor_pool as _descriptor_pool
from google.protobuf import message as _message
from google.protobuf import reflection as _reflection
from google.protobuf import symbol_database as _symbol_database

_sym_db = _symbol_database.Default()

DESCRIPTOR = _descriptor_pool.Default().AddSerializedFile(
    b'\n#proxy/hysteria/account/config.proto\x12\x1bxray.proxy.hysteria.account"\x17\n\x07Account\x12\x0c\n\x04auth\x18\x01 \x01(\t'
)

_ACCOUNT = DESCRIPTOR.message_types_by_name['Account']
Account = _reflection.GeneratedProtocolMessageType('Account', (_message.Message,), {
    'DESCRIPTOR': _ACCOUNT,
    '__module__': 'xray_api.proto.proxy.hysteria.account.config_pb2'
})
_sym_db.RegisterMessage(Account)
